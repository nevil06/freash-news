import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { handleChatQuery } from '@/lib/stock-chatbot'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

/**
 * POST /api/chat
 * Body: { query: string, sessionId?: string }
 * Returns: { response: string, sessionId: string, queriesUsed: number, queryLimit: number }
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json(
      { error: 'You must be logged in to use the stock chatbot.' },
      { status: 401 }
    )
  }

  try {
    const body = await request.json()
    const { query, sessionId } = body

    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Please provide a query.' },
        { status: 400 }
      )
    }

    if (query.length > 500) {
      return NextResponse.json(
        { error: 'Query too long. Please keep it under 500 characters.' },
        { status: 400 }
      )
    }

    const result = await handleChatQuery(user.id, query.trim(), sessionId)

    if (result.error === 'RATE_LIMIT_EXCEEDED') {
      return NextResponse.json(result, { status: 429 })
    }

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: 'An unexpected error occurred.' },
      { status: 500 }
    )
  }
}
