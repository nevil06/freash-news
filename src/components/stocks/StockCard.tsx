'use client'

import Link from 'next/link'
import Card from '../ui/Card'
import StockChart from './StockChart'
import WatchlistButton from './WatchlistButton'
import { TrendingUp, TrendingDown } from 'lucide-react'

interface StockCardProps {
  ticker: string
  companyName: string
  price: number
  changePercent: number
}

export default function StockCard({ ticker, companyName, price, changePercent }: StockCardProps) {
  const isPositive = changePercent >= 0

  return (
    <Card hoverEffect={true} glass={true} className="flex flex-col h-full">
      
      {/* Top Details */}
      <div className="p-5 flex-grow space-y-4">
        
        {/* Row with Ticker & Watchlist star button */}
        <div className="flex items-center justify-between gap-3">
          <Link href={`/stocks/${ticker}`} className="group space-y-0.5">
            <h4 className="text-sm font-black text-slate-800 dark:text-white group-hover:text-brand-500 transition-colors uppercase tracking-wider">
              {ticker}
            </h4>
            <p className="text-[10px] text-slate-400 font-semibold truncate max-w-[140px] uppercase">
              {companyName}
            </p>
          </Link>
          <WatchlistButton ticker={ticker} companyName={companyName} />
        </div>

        {/* Price & Change */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-2xl font-black font-display text-slate-800 dark:text-white tabular-nums">
            ₹{price.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <span className={`inline-flex items-center gap-0.5 text-xs font-black rounded-lg px-2 py-0.5 uppercase tracking-wide ${
            isPositive
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20'
          }`}>
            {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            <span>{isPositive ? '+' : ''}{changePercent}%</span>
          </span>
        </div>

      </div>

      {/* Sparkline Visual Bottom */}
      <div className="h-16 w-full p-1 bg-surface-container-low dark:bg-surface-container border-t border-slate-100/30 dark:border-slate-700/20 flex items-center justify-center">
        <StockChart basePrice={price} changePercent={changePercent} height={60} />
      </div>

    </Card>
  )
}
