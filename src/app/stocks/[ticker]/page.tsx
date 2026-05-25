import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { fetchStockPrice, POPULAR_INDIAN_STOCKS } from '@/lib/stock-api'
import StockChart from '@/components/stocks/StockChart'
import StockExplainer from '@/components/stocks/StockExplainer'
import WatchlistButton from '@/components/stocks/WatchlistButton'
import StockDetailAlerts from '@/components/stocks/StockDetailAlerts'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, TrendingUp, TrendingDown, Activity, BarChart3, Building2, Layers } from 'lucide-react'

export const dynamic = 'force-dynamic'

interface StockDetailPageProps {
  params: {
    ticker: string
  }
}

export async function generateMetadata({ params }: StockDetailPageProps) {
  const ticker = decodeURIComponent(params.ticker).toUpperCase()
  const companyName = POPULAR_INDIAN_STOCKS.find(s => s.ticker === ticker)?.name || ticker
  return {
    title: `${companyName} (${ticker}) — Stock Price & AI Analysis | Taza Khabar`,
    description: `Live price, AI-powered movement explanation, and related news for ${companyName} on BSE/NSE.`,
  }
}

export default async function StockDetailPage({ params }: StockDetailPageProps) {
  const ticker = decodeURIComponent(params.ticker).toUpperCase()
  const supabase = await createClient()

  // 1. Fetch current price
  let quote
  try {
    quote = await fetchStockPrice(ticker)
  } catch (err) {
    console.error('Failed to get stock quote for detail:', ticker, err)
    return notFound()
  }

  // Find company name
  const companyName = POPULAR_INDIAN_STOCKS.find(s => s.ticker === ticker)?.name || 'Indian Equity Company'

  // 2. Fetch stock metadata from stocks table (if exists)
  const { data: stockData } = await supabaseAdmin
    .from('stocks')
    .select('*')
    .eq('ticker', ticker)
    .maybeSingle()

  // 3. Fetch price history for sparkline
  const { data: history } = await supabaseAdmin
    .from('stock_history')
    .select('price, recorded_at')
    .eq('ticker', ticker)
    .order('recorded_at', { ascending: true })
    .limit(30)

  // 4. Fetch related news from summaries
  const queryName = companyName.split(' ')[0]
  const { data: relatedArticles } = await supabase
    .from('articles')
    .select('title')
    .or(`title.ilike.%${ticker}%,title.ilike.%${queryName}%`)
    .order('published_at', { ascending: false })
    .limit(4)

  const relatedHeadlines = relatedArticles?.map(a => a.title) || []

  // 5. Fetch related summaries for display
  const { data: relatedSummaries } = await supabaseAdmin
    .from('summaries')
    .select(`
      id, headline, summary, tags, sentiment, created_at,
      article_clusters (id, credibility_score, article_count)
    `)
    .or('tags.cs.{stocks},tags.cs.{business}')
    .order('created_at', { ascending: false })
    .limit(3)

  // 6. Check auth + watchlist + alerts
  const { data: { user } } = await supabase.auth.getUser()
  let userAlerts: any[] = []
  if (user) {
    const { data: alerts } = await supabase
      .from('stock_alerts')
      .select('*')
      .eq('user_id', user.id)
      .eq('ticker', ticker)
      .eq('is_triggered', false)
    userAlerts = alerts || []
  }

  const isPositive = quote.change_percent >= 0
  const aiExplanation = stockData?.ai_explanation || null

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6 pb-20">
      
      {/* Back to Stocks Dashboard */}
      <Link
        href="/stocks"
        className="inline-flex items-center gap-2 text-text-muted hover:text-saffron-400 text-xs font-semibold transition-colors duration-300"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Markets</span>
      </Link>

      {/* Hero Price Card */}
      <div className="glass border border-ink-700/30 rounded-2xl p-6 sm:p-8 shadow-tonal-xl space-y-6">
        
        {/* Company Name & Watchlist */}
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black font-display text-text-primary uppercase tracking-wider">
              {ticker.replace('.BSE', '')}
            </h1>
            <p className="text-xs text-text-muted font-bold uppercase mt-1">
              {companyName} • BSE/NSE Indian Exchange
            </p>
          </div>
          <WatchlistButton ticker={ticker} companyName={companyName} />
        </div>

        {/* Price + Chart */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2">
            <p className="text-[10px] font-extrabold uppercase text-text-muted tracking-wider">Current Market Price</p>
            <div className="flex items-baseline gap-3">
              <span className="text-4xl font-black font-mono text-text-primary">
                ₹{quote.price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
              <span className={`inline-flex items-center gap-0.5 text-xs font-black rounded-lg px-2.5 py-0.5 uppercase tracking-wider ${
                isPositive
                  ? 'bg-market-up/10 text-market-up border border-market-up/20'
                  : 'bg-market-down/10 text-market-down border border-market-down/20'
              }`}>
                {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                <span>{isPositive ? '+' : ''}{quote.change_percent}%</span>
              </span>
            </div>
            {quote.fetched_at && (
              <p className="text-[9px] text-text-muted font-semibold italic">
                Last updated: {new Date(quote.fetched_at).toLocaleString('en-IN')}
              </p>
            )}
          </div>

          {/* Chart */}
          <div className="h-28 w-full p-2 bg-ink-800/50 border border-ink-700/20 rounded-2xl">
            <StockChart basePrice={quote.price} changePercent={quote.change_percent} height={96} />
          </div>
        </div>

        {/* Key Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {[
            { label: 'Volume', value: quote.volume ? quote.volume.toLocaleString('en-IN') : 'N/A', icon: BarChart3 },
            { label: 'Open', value: stockData?.open_price ? `₹${Number(stockData.open_price).toLocaleString('en-IN')}` : 'N/A', icon: Activity },
            { label: 'High', value: stockData?.high_price ? `₹${Number(stockData.high_price).toLocaleString('en-IN')}` : 'N/A', icon: TrendingUp },
            { label: 'Low', value: stockData?.low_price ? `₹${Number(stockData.low_price).toLocaleString('en-IN')}` : 'N/A', icon: TrendingDown },
          ].map((stat) => (
            <div key={stat.label} className="bg-ink-800/40 border border-ink-700/20 rounded-xl p-3 text-center">
              <stat.icon className="w-3.5 h-3.5 mx-auto text-text-muted mb-1" />
              <p className="text-[9px] font-bold text-text-muted uppercase tracking-wider">{stat.label}</p>
              <p className="text-sm font-bold font-mono text-text-primary mt-0.5">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* AI Explanation */}
      {aiExplanation ? (
        <div className="glass border border-ink-700/30 rounded-2xl p-5 shadow-tonal-lg">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-6 h-6 rounded-lg gradient-brand flex items-center justify-center">
              <Layers className="w-3.5 h-3.5 text-white" />
            </div>
            <h3 className="text-xs font-black text-text-primary uppercase tracking-wider">Why is this moving?</h3>
          </div>
          <p className="text-sm text-text-secondary leading-relaxed">{aiExplanation}</p>
          <p className="text-[9px] text-text-muted mt-2 font-semibold italic">
            Source: Taza Khabar AI · Updated {stockData?.explanation_updated_at ? new Date(stockData.explanation_updated_at).toLocaleString('en-IN') : 'recently'}
          </p>
        </div>
      ) : (
        <StockExplainer
          ticker={ticker}
          changePercent={quote.change_percent}
          headlines={relatedHeadlines}
        />
      )}

      {/* Price Alerts Section */}
      <StockDetailAlerts
        ticker={ticker}
        companyName={companyName}
        currentPrice={quote.price}
        existingAlerts={userAlerts}
        isLoggedIn={!!user}
      />

      {/* Related News */}
      {relatedSummaries && relatedSummaries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-black text-text-primary uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-saffron-400" />
            Related Market News
          </h3>
          <div className="space-y-2">
            {relatedSummaries.map((s: any) => (
              <div key={s.id} className="glass border border-ink-700/20 rounded-xl p-4 saffron-hover transition-all">
                <p className="text-xs font-bold text-text-primary">{s.headline}</p>
                <p className="text-[10px] text-text-secondary mt-1 line-clamp-2">{s.summary}</p>
                <div className="flex items-center gap-2 mt-2">
                  <span className={`text-[8px] font-bold px-1.5 py-0.5 rounded-full uppercase ${
                    s.sentiment === 'positive' ? 'bg-market-up/10 text-market-up' :
                    s.sentiment === 'negative' ? 'bg-market-down/10 text-market-down' :
                    'bg-ink-700/50 text-text-muted'
                  }`}>
                    {s.sentiment || 'neutral'}
                  </span>
                  <span className="text-[8px] text-text-muted font-semibold">
                    {new Date(s.created_at).toLocaleDateString('en-IN')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
