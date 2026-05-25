import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import crypto from 'crypto'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('x-razorpay-signature')

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET

  if (!webhookSecret) {
    console.warn('RAZORPAY_WEBHOOK_SECRET not defined. Webhook verification bypassed for development.')
  } else {
    // Verify signature
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(body)
      .digest('hex')

    if (signature !== expectedSignature) {
      console.error('Invalid Razorpay signature received.')
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
    }
  }

  try {
    const event = JSON.parse(body)
    const { payload } = event

    console.log(`Razorpay Webhook received event: ${event.event}`)

    switch (event.event) {
      case 'subscription.activated':
      case 'subscription.charged': {
        const subscription = payload.subscription.entity
        const userId = subscription.notes?.user_id

        if (userId) {
          // Determine tier from plan_id
          const planId = subscription.plan_id
          const tier = planId.toLowerCase().includes('premium') ? 'premium' : 'pro'

          // 1. Update user's profile tier
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ subscription_tier: tier })
            .eq('id', userId)

          if (profileError) {
            console.error(`Webhook profile update error for user ${userId}:`, profileError)
          }

          // 2. Upsert subscription record in database
          const { error: subError } = await supabaseAdmin
            .from('subscriptions')
            .upsert({
              user_id: userId,
              razorpay_subscription_id: subscription.id,
              razorpay_plan_id: subscription.plan_id,
              status: 'active',
              current_period_start: new Date(subscription.current_start * 1000).toISOString(),
              current_period_end: new Date(subscription.current_end * 1000).toISOString(),
            })

          if (subError) {
            console.error(`Webhook subscription record upsert error for user ${userId}:`, subError)
          }

          console.log(`Successfully activated ${tier} subscription tier for user ${userId}.`)
        }
        break
      }

      case 'subscription.cancelled':
      case 'subscription.expired': {
        const subscription = payload.subscription.entity
        const userId = subscription.notes?.user_id

        if (userId) {
          // Reset subscription tier to free
          const { error: profileError } = await supabaseAdmin
            .from('profiles')
            .update({ subscription_tier: 'free' })
            .eq('id', userId)

          if (profileError) {
            console.error(`Webhook profile reset error for user ${userId}:`, profileError)
          }

          const { error: subError } = await supabaseAdmin
            .from('subscriptions')
            .update({ status: event.event === 'subscription.cancelled' ? 'cancelled' : 'expired' })
            .eq('razorpay_subscription_id', subscription.id)

          if (subError) {
            console.error(`Webhook subscription record update error for sub ${subscription.id}:`, subError)
          }

          console.log(`Successfully deactivated subscription for user ${userId}. Status: free.`)
        }
        break
      }

      default:
        console.log(`Unhandled Razorpay webhook event category: ${event.event}`)
    }

    return NextResponse.json({ received: true })

  } catch (error: any) {
    console.error('Razorpay Webhook execution failed:', error)
    return NextResponse.json({ error: 'Webhook processing failed', details: error.message }, { status: 500 })
  }
}
