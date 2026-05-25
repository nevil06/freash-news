import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * GET /api/stocks/alerts — List user's active price alerts
 * POST /api/stocks/alerts — Create a new price alert
 * DELETE /api/stocks/alerts?id=xxx — Remove a price alert
 */

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: alerts, error } = await supabase
    .from('stock_alerts')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ alerts })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const { ticker, alert_type, target_value, notification_channel } = body

  // Validate inputs
  if (!ticker || !alert_type || target_value == null) {
    return NextResponse.json(
      { error: 'Missing required fields: ticker, alert_type, target_value' },
      { status: 400 }
    )
  }

  if (!['above', 'below', 'change_percent'].includes(alert_type)) {
    return NextResponse.json(
      { error: 'alert_type must be one of: above, below, change_percent' },
      { status: 400 }
    )
  }

  // Check alert limit (free: 3 alerts, pro: 20, premium: unlimited)
  const { data: profile } = await supabase
    .from('profiles')
    .select('subscription_tier')
    .eq('id', user.id)
    .single()

  const tier = profile?.subscription_tier || 'free'
  const limits: Record<string, number> = { free: 3, pro: 20, premium: 999 }
  const maxAlerts = limits[tier] || 3

  const { count } = await supabase
    .from('stock_alerts')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('is_triggered', false)

  if ((count || 0) >= maxAlerts) {
    return NextResponse.json(
      { error: `You can have up to ${maxAlerts} active alerts on your ${tier} plan.` },
      { status: 403 }
    )
  }

  const { data: alert, error } = await supabase
    .from('stock_alerts')
    .insert({
      user_id: user.id,
      ticker,
      alert_type,
      target_value: parseFloat(target_value),
      notification_channel: notification_channel || ['push'],
    })
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ alert }, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const alertId = searchParams.get('id')

  if (!alertId) {
    return NextResponse.json({ error: 'Missing alert id parameter' }, { status: 400 })
  }

  const { error } = await supabase
    .from('stock_alerts')
    .delete()
    .eq('id', alertId)
    .eq('user_id', user.id) // RLS also enforces this, but be explicit

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
