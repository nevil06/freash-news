import { createClient } from '@/lib/supabase/server'
import ArticleFeed from '@/components/news/ArticleFeed'
import TrendingBar from '@/components/news/TrendingBar'
import StockTickerRow from '@/components/stocks/StockTickerRow'
import { POPULAR_INDIAN_STOCKS, fetchStockPrice } from '@/lib/stock-api'
import { MOCK_SUMMARIES } from '@/lib/mock-data'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const supabase = await createClient()
  
  // Try to get authenticated user
  const { data: { user } } = await supabase.auth.getUser()

  let interests: string[] = []
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('interests')
      .eq('id', user.id)
      .single()
    
    interests = profile?.interests || []
  }

  // Fetch live or mock stock prices for the ticker bar row
  const stockPromises = POPULAR_INDIAN_STOCKS.map(async (stock) => {
    try {
      const quote = await fetchStockPrice(stock.ticker)
      return {
        ticker: stock.ticker.replace('.BSE', ''),
        name: stock.name,
        price: quote.price,
        changePercent: quote.change_percent,
      }
    } catch (e) {
      return {
        ticker: stock.ticker.replace('.BSE', ''),
        name: stock.name,
        price: 0,
        changePercent: 0,
      }
    }
  })
  
  const initialStocks = await Promise.all(stockPromises)

  // Fetch initial summaries from database
  let summaries: any[] = []
  try {
    const { data } = await supabase
      .from('summaries')
      .select(`
        *,
        article_clusters (
          id, representative_title, article_count, 
          credibility_score, category, created_at
        )
      `)
      .order('created_at', { ascending: false })
      .limit(20)
    
    summaries = data || []
  } catch (error) {
    console.error('Error loading summaries from Supabase. Falling back to high-fidelity mocks.', error)
    summaries = []
  }

  // Fallback to high-fidelity mocks if empty database
  const activeSummaries = summaries.length > 0 ? summaries : MOCK_SUMMARIES

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      
      {/* 1. Live Stock Ticker Row Widget right at the top */}
      <StockTickerRow initialStocks={initialStocks} />

      {/* 2. Intro Header */}
      <div className="space-y-2 mt-2">
        <h1 className="text-4xl font-extrabold tracking-tight font-display bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-650 dark:from-white dark:via-slate-200 dark:to-indigo-400 bg-clip-text text-transparent sm:text-5xl">
          Taza Khabar — Indian News Intelligence
        </h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
          Indian-centric news intelligence simplified. Get unbiased, 60-word summaries validated by multiple distinct sources in your regional language.
        </p>
      </div>

      {/* 3. Hot topics ribbon */}
      <TrendingBar />

      {/* 4. Feed Area */}
      <div className="pt-2">
        <ArticleFeed initialSummaries={activeSummaries} userInterests={interests} initialCategory="all" />
      </div>

    </div>
  )
}
