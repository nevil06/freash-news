import { NextRequest, NextResponse } from 'next/server'
import { explainStockMove } from '@/lib/stock-explainer'

export async function POST(request: NextRequest) {
  try {
    const { ticker, changePercent, headlines } = await request.json()

    if (!ticker || changePercent === undefined) {
      return NextResponse.json({ error: 'Missing ticker or changePercent parameters' }, { status: 400 })
    }

    const explanation = await explainStockMove(ticker, changePercent, headlines || [])
    return NextResponse.json(explanation)
  } catch (error: any) {
    console.error('Stock explanation route error:', error)
    return NextResponse.json({ error: 'Failed to explain stock movement', details: error.message }, { status: 500 })
  }
}
