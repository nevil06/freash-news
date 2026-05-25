import { createClient } from '@/lib/supabase/server'
import { fetchStockPrice, POPULAR_INDIAN_STOCKS } from '@/lib/stock-api'
import StockCard from '@/components/stocks/StockCard'
import Link from 'next/link'
import Badge from '@/components/ui/Badge'
import { Sparkles, TrendingUp, Search } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function StocksPage() {
  const supabase = await createClient()

  // Try to load user watchlist
  const { data: { user } } = await supabase.auth.getUser()

  let watchlist: any[] = []
  if (user) {
    const { data } = await supabase
      .from('stock_watchlist')
      .select('*')
      .eq('user_id', user.id)

    watchlist = data || []
  }

  // Load prices for watchlist or fall back to popular defaults
  const renderStocks = watchlist.length > 0 
    ? watchlist.map(w => ({ ticker: w.ticker, name: w.company_name }))
    : POPULAR_INDIAN_STOCKS

  const stockQuotes = await Promise.all(
    renderStocks.map(async (stock) => {
      try {
        const quote = await fetchStockPrice(stock.ticker)
        return {
          ...stock,
          price: quote.price,
          changePercent: quote.change_percent,
        }
      } catch (err) {
        console.error(`Failed to fetch quote for ${stock.ticker}:`, err)
        return {
          ...stock,
          price: 0,
          changePercent: 0,
        }
      }
    })
  )

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      
      {/* Stocks Title Header */}
      <div className="space-y-2 mt-4">
        <div className="flex items-center gap-2">
          <h1 className="text-4xl font-extrabold tracking-tight font-display bg-gradient-to-r from-slate-900 via-slate-800 to-brand-600 dark:from-white dark:via-slate-200 dark:to-brand-400 bg-clip-text text-transparent sm:text-5xl">
            Stock Market Intelligence
          </h1>
          {watchlist.length > 0 && (
            <Badge variant="success" className="uppercase font-extrabold tracking-wider text-[9px] mt-1.5 animate-pulse">
              Watchlist active
            </Badge>
          )}
        </div>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
          Track popular Indian stocks listed on the BSE and NSE exchanges. Click any stock to view AI-generated jargon-free corporate movement summaries.
        </p>
      </div>

      {/* Star banner for guests */}
      {!user && (
        <div className="p-4 gradient-brand-subtle border border-brand-500/15 rounded-2xl flex items-center gap-3">
          <div className="p-2 gradient-brand text-white rounded-xl shadow-lg shadow-brand-500/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Track your own stocks</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-semibold">
              <Link href="/login?redirect=/stocks" className="text-brand-500 hover:text-brand-600 underline font-extrabold">Sign in</Link> to customize your stock watchlist and get daily updates.
            </p>
          </div>
        </div>
      )}

      {/* Stock Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
        {stockQuotes.map((stock) => (
          <StockCard
            key={stock.ticker}
            ticker={stock.ticker}
            companyName={stock.name}
            price={stock.price}
            changePercent={stock.changePercent}
          />
        ))}
      </div>

      {/* Default popular stocks list references if watchlist active */}
      {watchlist.length > 0 && (
        <div className="pt-8 space-y-4">
          <h3 className="text-lg font-bold font-display text-slate-800 dark:text-slate-200">
            Discover Popular Indian Stocks
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {POPULAR_INDIAN_STOCKS.filter(p => !watchlist.some(w => w.ticker === p.ticker)).map((stock) => (
              <Link
                key={stock.ticker}
                href={`/stocks/${stock.ticker}`}
                className="glass border border-slate-200/40 dark:border-slate-700/30 rounded-2xl p-4 hover:border-brand-400/30 transition-all duration-300 flex items-center justify-between hover:shadow-tonal-lg active:scale-[0.99]"
              >
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-white uppercase truncate">{stock.ticker}</h4>
                  <p className="text-[9px] text-slate-400 font-semibold truncate uppercase mt-0.5">{stock.name}</p>
                </div>
                <TrendingUp className="w-4 h-4 text-slate-400 shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}

    </div>
  )
}
