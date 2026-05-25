import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { fetchStockPrice, POPULAR_INDIAN_STOCKS } from '@/lib/stock-api'
import { explainStockMove } from '@/lib/stock-explainer'

export const dynamic = 'force-dynamic'
export const maxDuration = 60 // Allow up to 60s for stock processing

/**
 * Cron job: Update stock prices and check price alerts.
 * Runs every 15 minutes during market hours (9:15 AM – 3:30 PM IST, Mon-Fri).
 * Configured in vercel.json: "* /15 9-16 * * 1-5"
 */
export async function GET(request: NextRequest) {
  // Security: verify cron secret
  const authHeader = request.headers.get('authorization')
  if (
    process.env.NODE_ENV === 'production' &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('Starting update-stocks cron execution...')

    // Check if Indian market is open (IST = UTC+5:30)
    const now = new Date()
    const istOffset = 5.5 * 60 * 60 * 1000
    const istTime = new Date(now.getTime() + istOffset)
    const hours = istTime.getUTCHours()
    const minutes = istTime.getUTCMinutes()
    const day = istTime.getUTCDay() // 0=Sun, 6=Sat
    
    const marketTimeInMinutes = hours * 60 + minutes
    const marketOpen = 9 * 60 + 15   // 9:15 AM
    const marketClose = 15 * 60 + 30 // 3:30 PM
    const isWeekday = day >= 1 && day <= 5
    const isMarketHours = marketTimeInMinutes >= marketOpen && marketTimeInMinutes <= marketClose

    if (!isWeekday || !isMarketHours) {
      console.log(`Market closed (IST: ${hours}:${minutes.toString().padStart(2, '0')}, Day: ${day}). Skipping update.`)
      return NextResponse.json({ 
        success: true, 
        skipped: true, 
        reason: 'Market closed',
        istTime: `${hours}:${minutes.toString().padStart(2, '0')}`,
      })
    }

    // Step 1: Fetch all tracked stocks
    const { data: trackedStocks } = await supabaseAdmin
      .from('stocks')
      .select('ticker, name, current_price')

    const stockList = trackedStocks?.length 
      ? trackedStocks 
      : POPULAR_INDIAN_STOCKS.map(s => ({ ticker: s.ticker, name: s.name, current_price: null }))

    let updated = 0
    let alertsTriggered = 0
    const bigMovers: { ticker: string; change: number }[] = []

    // Step 2: Fetch and update each stock
    for (const stock of stockList) {
      try {
        const quote = await fetchStockPrice(stock.ticker)
        
        // Update stocks table
        const { error: upsertError } = await supabaseAdmin
          .from('stocks')
          .upsert({
            ticker: stock.ticker,
            name: stock.name,
            current_price: quote.price,
            change_percent: quote.change_percent,
            volume: quote.volume,
            last_updated: new Date().toISOString(),
          }, { onConflict: 'ticker' })

        if (upsertError) {
          console.error(`Failed to upsert stock ${stock.ticker}:`, upsertError)
          continue
        }

        // Save price history for sparkline charts
        await supabaseAdmin
          .from('stock_history')
          .insert({
            ticker: stock.ticker,
            price: quote.price,
            volume: quote.volume,
          })

        updated++

        // Track big movers (2%+ change) for AI explanation
        if (Math.abs(quote.change_percent) >= 2) {
          bigMovers.push({ ticker: stock.ticker, change: quote.change_percent })
        }

        // Rate limit: 150ms between Alpha Vantage calls
        await new Promise(resolve => setTimeout(resolve, 150))
      } catch (err) {
        console.error(`Error fetching stock ${stock.ticker}:`, err)
      }
    }

    // Step 3: Check price alerts for triggered conditions
    const { data: activeAlerts } = await supabaseAdmin
      .from('stock_alerts')
      .select('*')
      .eq('is_triggered', false)

    if (activeAlerts && activeAlerts.length > 0) {
      for (const alert of activeAlerts) {
        // Get current price for this alert's ticker
        const { data: stockData } = await supabaseAdmin
          .from('stocks')
          .select('current_price, change_percent')
          .eq('ticker', alert.ticker)
          .single()

        if (!stockData) continue

        let triggered = false
        const price = Number(stockData.current_price)
        const target = Number(alert.target_value)

        switch (alert.alert_type) {
          case 'above':
            triggered = price >= target
            break
          case 'below':
            triggered = price <= target
            break
          case 'change_percent':
            triggered = Math.abs(Number(stockData.change_percent)) >= target
            break
        }

        if (triggered) {
          // Mark alert as triggered
          await supabaseAdmin
            .from('stock_alerts')
            .update({ 
              is_triggered: true, 
              triggered_at: new Date().toISOString() 
            })
            .eq('id', alert.id)

          alertsTriggered++

          // TODO: Send notification via WhatsApp/push based on alert.notification_channel
          console.log(`Alert triggered for ${alert.ticker}: ${alert.alert_type} ${alert.target_value} (current: ${price})`)
        }
      }
    }

    // Step 4: Generate AI explanations for big movers
    for (const mover of bigMovers) {
      try {
        // Find related news headlines for this stock
        const { data: relatedNews } = await supabaseAdmin
          .from('summaries')
          .select('headline, tags')
          .order('created_at', { ascending: false })
          .limit(5)

        const headlines = relatedNews
          ?.filter(n => n.tags?.some((t: string) => 
            t.toLowerCase().includes('stocks') || 
            t.toLowerCase().includes('business')
          ))
          .map(n => n.headline) || []

        const explanation = await explainStockMove(mover.ticker, mover.change, headlines)

        if (explanation?.explanation) {
          await supabaseAdmin
            .from('stocks')
            .update({ 
              ai_explanation: explanation.explanation,
              explanation_updated_at: new Date().toISOString(),
            })
            .eq('ticker', mover.ticker)
        }

        // Rate limit Gemini calls
        await new Promise(resolve => setTimeout(resolve, 4000))
      } catch (err) {
        console.error(`AI explanation failed for ${mover.ticker}:`, err)
      }
    }

    return NextResponse.json({
      success: true,
      updated,
      alertsTriggered,
      bigMovers: bigMovers.length,
      timestamp: new Date().toISOString(),
    })
  } catch (error: any) {
    console.error('Cron update-stocks error:', error)
    return NextResponse.json({ error: 'Pipeline failed', details: error.message }, { status: 500 })
  }
}
