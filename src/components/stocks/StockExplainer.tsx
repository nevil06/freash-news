'use client'

import { useState, useEffect } from 'react'
import { Sparkles, TrendingUp, AlertTriangle } from 'lucide-react'
import Skeleton from '../ui/Skeleton'

interface StockExplainerProps {
  ticker: string
  changePercent: number
  headlines: string[]
}

export default function StockExplainer({ ticker, changePercent, headlines }: StockExplainerProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchExplanation = async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch('/api/stocks/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticker,
            changePercent,
            headlines,
          }),
        })

        const json = await res.json()
        if (res.ok && json.explanation) {
          setData(json)
        } else {
          throw new Error(json.error || 'Failed to explain stock movement.')
        }
      } catch (err: any) {
        console.error(err)
        setError('Failed to fetch AI explanation. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    fetchExplanation()
  }, [ticker, changePercent, headlines])

  if (loading) {
    return (
      <div className="p-6 gradient-brand-subtle border border-brand-500/15 rounded-2xl animate-pulse space-y-4">
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5 rounded-full" />
          <Skeleton className="h-5 w-32" />
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="p-5 bg-rose-500/5 border border-rose-500/20 rounded-2xl flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
        <div>
          <h4 className="text-sm font-bold text-rose-600 dark:text-rose-400">Explanation Unavailable</h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-semibold">
            {error || 'An unexpected error occurred.'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 gradient-brand-subtle border border-brand-500/15 rounded-2xl space-y-4">
      
      {/* Title */}
      <div className="flex items-center gap-2.5">
        <div className="p-1.5 gradient-brand text-white rounded-xl shadow-lg shadow-brand-500/20">
          <Sparkles className="w-4 h-4" />
        </div>
        <h4 className="text-sm font-black bg-gradient-to-r from-brand-600 to-accent-600 bg-clip-text text-transparent uppercase tracking-wider">
          AI Jargon-Free Move Explainer
        </h4>
      </div>

      {/* Explanation Text */}
      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed font-semibold">
        {data.explanation}
      </p>

      {/* Related News Bullet points inside explanation */}
      {data.related_news && data.related_news.length > 0 && (
        <div className="pt-3 border-t border-brand-500/10 space-y-2">
          <h5 className="text-[10px] font-extrabold uppercase text-slate-500 tracking-wider">Key News Factors:</h5>
          <ul className="space-y-1.5">
            {data.related_news.map((item: string, idx: number) => (
              <li key={idx} className="flex items-start gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <TrendingUp className="w-3.5 h-3.5 text-brand-500 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

    </div>
  )
}
