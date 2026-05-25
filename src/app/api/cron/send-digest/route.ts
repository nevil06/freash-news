import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { sendWhatsAppDigest, generateWhatsAppDigest } from '@/lib/twilio'
import { sendEmailDigest } from '@/lib/resend'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (
    process.env.NODE_ENV === 'production' &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('Starting daily newsletter dispatch cron...')

    // 1. Fetch top summaries generated in the last 24 hours
    const past24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    
    const { data: topStories, error: storiesError } = await supabaseAdmin
      .from('summaries')
      .select('*, article_clusters(*)')
      .gte('created_at', past24Hours)
      .order('created_at', { ascending: false })
      .limit(10)

    if (storiesError) throw storiesError

    if (!topStories || topStories.length === 0) {
      console.log('No articles found in the last 24 hours. Skipping dispatch.')
      return NextResponse.json({ message: 'No stories to send today' })
    }

    // 2. Fetch users opted-in for WhatsApp
    const { data: whatsappUsers, error: waError } = await supabaseAdmin
      .from('profiles')
      .select('phone_number, interests, full_name')
      .eq('whatsapp_opt_in', true)
      .not('phone_number', 'is', null)

    if (waError) console.error('Error fetching WhatsApp opt-in users:', waError)

    // 3. Fetch users opted-in for Email
    const { data: emailUsers, error: emailError } = await supabaseAdmin
      .from('profiles')
      .select('id, interests, full_name')
      .eq('email_digest_opt_in', true)

    if (emailError) console.error('Error fetching Email opt-in users:', emailError)

    let whatsappSent = 0
    let emailSent = 0

    // 4. Send WhatsApp digests
    if (whatsappUsers && whatsappUsers.length > 0) {
      for (const user of whatsappUsers) {
        try {
          const digestText = await generateWhatsAppDigest(user.interests || [], topStories)
          await sendWhatsAppDigest(user.phone_number!, digestText)
          whatsappSent++
        } catch (e) {
          console.error(`WhatsApp dispatch failed for number ${user.phone_number}:`, e)
        }
      }
    }

    // 5. Send Email digests
    if (emailUsers && emailUsers.length > 0) {
      for (const user of emailUsers) {
        try {
          // Get user's email address from auth.users (requires service role key to access admin API)
          const { data: authUser, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(user.id)
          
          if (authUserError) {
            console.error(`Failed to fetch auth user email for profile ${user.id}:`, authUserError)
            continue
          }

          const email = authUser?.user?.email
          if (email) {
            // Filter top 5 stories matching interests, fallback to top stories
            let relevant = topStories
              .filter(s => s.tags?.some((t: string) => user.interests?.includes(t.toLowerCase())))
              .slice(0, 5)

            if (relevant.length === 0) {
              relevant = topStories.slice(0, 5)
            }

            await sendEmailDigest(email, user.full_name, relevant)
            emailSent++
          }
        } catch (e) {
          console.error(`Email dispatch failed for user ID ${user.id}:`, e)
        }
      }
    }

    console.log(`Cron dispatch completed. WhatsApps sent: ${whatsappSent}. Emails sent: ${emailSent}.`)
    return NextResponse.json({
      success: true,
      whatsappSent,
      emailSent,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('Send-digest cron job failed:', error)
    return NextResponse.json({ error: 'Digest dispatch failed', details: error.message }, { status: 500 })
  }
}
