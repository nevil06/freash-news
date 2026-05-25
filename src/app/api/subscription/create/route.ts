import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Razorpay from 'razorpay'

const PLAN_IDS = {
  pro: process.env.RAZORPAY_PLAN_PRO_ID || 'plan_ABC123Mock',
  premium: process.env.RAZORPAY_PLAN_PREMIUM_ID || 'plan_DEF456Mock',
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  
  // Get active session
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized user access' }, { status: 401 })
  }

  try {
    const { plan } = await request.json()
    const planId = PLAN_IDS[plan as keyof typeof PLAN_IDS]

    if (!planId) {
      return NextResponse.json({ error: 'Invalid plan selected' }, { status: 400 })
    }

    // Verify key credentials
    const keyId = process.env.RAZORPAY_KEY_ID
    const keySecret = process.env.RAZORPAY_KEY_SECRET

    if (!keyId || !keySecret) {
      console.warn('RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET not defined. Returning development mock credentials.')
      return NextResponse.json({
        subscriptionId: 'sub_mock_' + Math.random().toString(36).substr(2, 9),
        razorpayKeyId: 'rzp_test_mockKeyId',
        mock: true
      })
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    })

    const subscription = await razorpay.subscriptions.create({
      plan_id: planId,
      total_count: 12, // 12 billing periods max
      quantity: 1,
      customer_notify: 1,
      notes: {
        user_id: user.id,
        user_email: user.email || '',
      },
    })

    return NextResponse.json({
      subscriptionId: subscription.id,
      razorpayKeyId: keyId,
    })

  } catch (error: any) {
    console.error('Razorpay subscription initialization failed:', error)
    return NextResponse.json({ error: 'Subscription creation failed', details: error.message }, { status: 500 })
  }
}
