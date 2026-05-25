import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

const STOCK_SYSTEM_PROMPT = `You are the AI engine for Fresh News, specializing in stock market simplified news.
Explain why this stock moved in 50–70 words for a first-time investor who has no financial background.

CORE PRINCIPLES:
1. Write in plain, beginner-friendly English.
2. NEVER use technical jargon: bullish, bearish, resistance levels, support, moving averages, MACD, RSI, candlestick patterns, or complex indicators.
3. Instead of "bearish sentiments", say "investors are feeling worried". Instead of "revenue growth outpaced expenses", say "the company earned more money than it spent".
4. Link the stock price change directly to real-world corporate developments, news headlines, government announcements, or macroeconomic reasons.
5. If no related news headlines are available, explain based on standard sector dynamics (e.g. rising IT demand, fuel price hikes, banking regulations).
6. Return strictly valid JSON. Do not output any markup backticks, explanations, or surrounding text.

JSON Schema to return:
{
  "ticker": "stock ticker symbol",
  "change": "e.g. +1.25% or -0.75%",
  "explanation": "50-70 word plain english explanation of why the stock moved",
  "related_news": ["brief summary of headline 1", "brief summary of headline 2"]
}`

export async function explainStockMove(
  ticker: string,
  changePercent: number,
  relatedHeadlines: string[]
) {
  if (!process.env.GEMINI_API_KEY) {
    return {
      ticker,
      change: `${changePercent > 0 ? '+' : ''}${changePercent}%`,
      explanation: `This is a mock AI stock explanation for ${ticker}. In production, this section will call Google Gemini AI to analyze corporate announcements, sector regulations, and macroeconomic events to explain why this stock changed by ${changePercent}% in plain language.`,
      related_news: relatedHeadlines.slice(0, 2)
    }
  }

  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    systemInstruction: STOCK_SYSTEM_PROMPT,
  })

  const prompt = `[TASK: STOCK_EXPLAIN]
Ticker: ${ticker}
Change: ${changePercent > 0 ? '+' : ''}${changePercent}%
Related news headlines:
${relatedHeadlines.length > 0 
  ? relatedHeadlines.map((h, i) => `${i + 1}. ${h}`).join('\n') 
  : 'No corporate news headlines available for this stock today.'}
Market context: Indian stock market, BSE/NSE exchange`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('No JSON output found in Gemini response')
    }
    
    return JSON.parse(jsonMatch[0])
  } catch (error) {
    console.error(`Gemini explanation failed for stock ${ticker}:`, error)
    return {
      ticker,
      change: `${changePercent > 0 ? '+' : ''}${changePercent}%`,
      explanation: `We could not generate a live AI explanation at this moment. Generally, ${ticker} has been influenced by prevailing sector indices and macroeconomic indicators.`,
      related_news: []
    }
  }
}
