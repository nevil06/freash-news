import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabaseAdmin } from './supabase/admin'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

const TAZABOT_SYSTEM_PROMPT = `You are TazaBot, a stock market assistant inside the Fresh News app. You are STRICTLY limited to answering questions about stock prices, market movements, and related financial news.

RULES:
1. Only answer stock/market questions. For anything else say: "I can only help with stock and market queries. For news, check the main feed!"
2. Never give buy/sell recommendations. If asked, say: "I can't advise on investments — that requires a SEBI-registered advisor. Here's what the data shows:"
3. Always ground your answer in the data provided in [CONTEXT]. Never invent numbers or prices.
4. Explain in plain language — no jargon. If you must use a term like "market cap" or "volume", explain it in brackets immediately.
5. Keep answers under 100 words unless the user asks for more detail.
6. Always be factual and neutral. Never express optimism or pessimism about any stock.
7. End every answer with: "Source: Fresh News market data"
8. If the context doesn't have data about the stock the user asks about, say so honestly: "I don't have data on that stock right now. Try asking about one of the popular Indian stocks I track."
9. Format currency in Indian rupees (₹) with commas (e.g. ₹2,847.50).
10. Return plain text only. No markdown, no JSON, no code blocks.`

// Rate limits per subscription tier
const RATE_LIMITS: Record<string, number> = {
  free: 10,
  pro: 50,
  premium: 9999, // effectively unlimited
}

interface ChatMessage {
  role: 'user' | 'bot'
  content: string
  timestamp: string
}

interface ChatResult {
  response: string
  sessionId: string
  queriesUsed: number
  queryLimit: number
  error?: string
}

/**
 * Check if user has remaining queries for today.
 * Resets daily at midnight.
 */
async function checkRateLimit(userId: string, tier: string): Promise<{
  allowed: boolean
  used: number
  limit: number
  sessionId: string | null
}> {
  const limit = RATE_LIMITS[tier] || RATE_LIMITS.free
  const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD

  // Get or create today's session
  const { data: session } = await supabaseAdmin
    .from('chat_sessions')
    .select('id, query_count_today, last_query_date')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!session) {
    // Create new session
    const { data: newSession } = await supabaseAdmin
      .from('chat_sessions')
      .insert({
        user_id: userId,
        messages: [],
        query_count_today: 0,
        last_query_date: today,
      })
      .select('id')
      .single()

    return { allowed: true, used: 0, limit, sessionId: newSession?.id || null }
  }

  // Reset counter if it's a new day
  if (session.last_query_date !== today) {
    await supabaseAdmin
      .from('chat_sessions')
      .update({ query_count_today: 0, last_query_date: today })
      .eq('id', session.id)

    return { allowed: true, used: 0, limit, sessionId: session.id }
  }

  return {
    allowed: session.query_count_today < limit,
    used: session.query_count_today,
    limit,
    sessionId: session.id,
  }
}

/**
 * Build context from live stock data and recent news.
 */
async function buildContext(query: string): Promise<string> {
  // Fetch all tracked stock prices
  const { data: stocks } = await supabaseAdmin
    .from('stocks')
    .select('ticker, name, current_price, change_percent, volume, ai_explanation, last_updated')
    .order('ticker')

  // Fetch recent news summaries (last 24 hours, stock/business related)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data: recentNews } = await supabaseAdmin
    .from('summaries')
    .select('headline, summary, tags, sources, created_at')
    .gte('created_at', oneDayAgo)
    .order('created_at', { ascending: false })
    .limit(15)

  const stockContext = stocks?.map(s => 
    `${s.name} (${s.ticker}): ₹${s.current_price || 'N/A'}, Change: ${s.change_percent || 0}%, Volume: ${s.volume || 'N/A'}, Last updated: ${s.last_updated || 'N/A'}${s.ai_explanation ? `, AI analysis: ${s.ai_explanation}` : ''}`
  ).join('\n') || 'No stock data available.'

  const newsContext = recentNews
    ?.filter(n => n.tags?.some((t: string) => 
      ['stocks', 'business', 'india', 'world'].includes(t.toLowerCase())
    ))
    .map(n => `• ${n.headline} (Sources: ${n.sources?.join(', ') || 'Unknown'})`)
    .join('\n') || 'No recent market news available.'

  return `[STOCK DATA]\n${stockContext}\n\n[RECENT MARKET NEWS]\n${newsContext}`
}

/**
 * Main chatbot handler.
 */
export async function handleChatQuery(
  userId: string,
  query: string,
  existingSessionId?: string
): Promise<ChatResult> {
  // Step 1: Get user's subscription tier
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('subscription_tier')
    .eq('id', userId)
    .single()

  const tier = profile?.subscription_tier || 'free'

  // Step 2: Check rate limit
  const rateCheck = await checkRateLimit(userId, tier)
  
  if (!rateCheck.allowed) {
    return {
      response: `You've used all ${rateCheck.limit} queries for today. ${tier === 'free' ? 'Upgrade to Pro for 50 queries/day!' : 'Your limit resets at midnight.'}`,
      sessionId: rateCheck.sessionId || '',
      queriesUsed: rateCheck.used,
      queryLimit: rateCheck.limit,
      error: 'RATE_LIMIT_EXCEEDED',
    }
  }

  const sessionId = existingSessionId || rateCheck.sessionId || ''

  // Step 3: Get conversation history (last 6 messages)
  let conversationHistory: ChatMessage[] = []
  if (sessionId) {
    const { data: session } = await supabaseAdmin
      .from('chat_sessions')
      .select('messages')
      .eq('id', sessionId)
      .single()

    if (session?.messages) {
      conversationHistory = (session.messages as ChatMessage[]).slice(-6)
    }
  }

  // Step 4: Build context from live data
  const context = await buildContext(query)

  // Step 5: Call Gemini
  if (!process.env.GEMINI_API_KEY) {
    return {
      response: 'AI service is not configured. Please set up the Gemini API key.',
      sessionId,
      queriesUsed: rateCheck.used,
      queryLimit: rateCheck.limit,
      error: 'NO_API_KEY',
    }
  }

  try {
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.0-flash',
      systemInstruction: TAZABOT_SYSTEM_PROMPT,
    })

    // Build conversation for multi-turn
    const historyText = conversationHistory
      .map(m => `${m.role === 'user' ? 'User' : 'TazaBot'}: ${m.content}`)
      .join('\n')

    const prompt = `[CONTEXT]:\n${context}\n\n${historyText ? `[CONVERSATION HISTORY]:\n${historyText}\n\n` : ''}[USER QUERY]: ${query}`

    const result = await model.generateContent(prompt)
    const responseText = result.response.text()

    // Step 6: Save message to session
    const newMessages: ChatMessage[] = [
      ...conversationHistory,
      { role: 'user', content: query, timestamp: new Date().toISOString() },
      { role: 'bot', content: responseText, timestamp: new Date().toISOString() },
    ]

    await supabaseAdmin
      .from('chat_sessions')
      .update({
        messages: newMessages,
        query_count_today: rateCheck.used + 1,
      })
      .eq('id', sessionId)

    return {
      response: responseText,
      sessionId,
      queriesUsed: rateCheck.used + 1,
      queryLimit: rateCheck.limit,
    }
  } catch (error) {
    console.error('TazaBot Gemini error:', error)
    return {
      response: "I'm having trouble connecting to my AI service right now. Please try again in a moment.",
      sessionId,
      queriesUsed: rateCheck.used,
      queryLimit: rateCheck.limit,
      error: 'GEMINI_ERROR',
    }
  }
}
