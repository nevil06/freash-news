'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingUp, TrendingDown, Activity } from 'lucide-react'
import { useStocksRealtime } from '@/lib/stock-realtime'

interface StockTickerRowProps {
  initialStocks: Array<{
    ticker: string
    name: string
    price: number
    changePercent: number
  }>
}

export default function StockTickerRow({ initialStocks }: StockTickerRowProps) {
  // Use real-time updates if any updates occur in public.stocks table
  const formattedInitial = initialStocks.map(s => ({
    ticker: s.ticker.includes('.BSE') ? s.ticker : `${s.ticker}.BSE`,
    name: s.name,
    current_price: s.price,
    change_percent: s.changePercent,
  }))
  const liveStocks = useStocksRealtime(formattedInitial)
  const [stocks, setStocks] = useState(liveStocks)

  useEffect(() => {
    setStocks(liveStocks)
  }, [liveStocks])

  // Subtle ticker simulation to keep numbers lively in UI
  useEffect(() => {
    const timer = setInterval(() => {
      setStocks((prev) =>
        prev.map((s) => {
          const variance = (Math.random() - 0.5) * 0.05
          const newPrice = Number((s.current_price + variance).toFixed(2))
          const newChange = Number((s.change_percent + variance).toFixed(2))
          return { ...s, current_price: newPrice, change_percent: newChange }
        })
      )
    }, 4000)

    return () => clearInterval(timer)
  }, [])

  return (
    <div className="w-full glass border border-slate-200/30 dark:border-slate-700/30 rounded-2xl p-5 shadow-tonal-lg space-y-3.5 mb-6">
      
      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg gradient-brand">
            <Activity className="w-4 h-4 text-white" />
          </div>
          <span className="text-lg font-bold font-display text-slate-800 dark:text-slate-200">
            Market Live
          </span>
          <span className="text-[9px] font-black bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20 px-2 py-0.5 rounded-lg uppercase tracking-wider">
            NSE/BSE
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-time</span>
        </div>
      </div>

      {/* Horizontal List of Tickers */}
      <div className="flex items-center overflow-x-auto no-scrollbar gap-3 py-1 scroll-smooth">
        {stocks.map((stock) => {
          const isPositive = stock.change_percent >= 0
          const shortTicker = stock.ticker.replace('.BSE', '')
          return (
            <Link
              key={stock.ticker}
              href={`/stocks/${shortTicker}`}
              className="flex items-center justify-between p-4 bg-surface-container-lowest dark:bg-surface-container border border-slate-200/40 dark:border-slate-700/30 rounded-xl min-w-[210px] shrink-0 hover:border-brand-400/30 dark:hover:border-brand-400/20 hover:shadow-tonal-lg active:scale-[0.98] transition-all duration-300 gap-4"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">{shortTicker}</h4>
                <p className="text-[9px] text-slate-400 font-bold truncate max-w-[110px] uppercase leading-none">{stock.name}</p>
              </div>

              <div className="text-right space-y-1">
                <div 
                  id={`stock-price-${shortTicker}`}
                  className="text-sm font-black text-slate-800 dark:text-white font-mono tabular-nums transition-colors duration-500"
                >
                  ₹{stock.current_price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <span className={`inline-flex items-center gap-0.5 text-[10px] font-black rounded-lg px-1.5 py-0.5 ${
                  isPositive
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
                }`}>
                  {isPositive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
                  <span>{isPositive ? '+' : ''}{stock.change_percent}%</span>
                </span>
              </div>
            </Link>
          )
        })}
      </div>

    </div>
  )
}
