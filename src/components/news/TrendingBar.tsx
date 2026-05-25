'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { TrendingUp } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function TrendingBar() {
  const [trends, setTrends] = useState<any[]>([])
  const supabase = createClient()

  useEffect(() => {
    const fetchTrending = async () => {
      const { data } = await supabase
        .from('article_clusters')
        .select('id, representative_title, article_count')
        .order('article_count', { ascending: false })
        .limit(5)

      setTrends(data || [])
    }
    fetchTrending()
  }, [supabase])

  if (trends.length === 0) return null

  return (
    <div className="w-full gradient-brand-subtle border border-brand-500/10 dark:border-brand-500/15 py-2.5 overflow-hidden flex items-center mb-6 rounded-2xl">
      <div className="flex items-center gap-1.5 px-4 font-bold text-xs text-brand-600 dark:text-brand-400 border-r border-brand-500/20 shrink-0">
        <TrendingUp className="w-4 h-4" />
        <span className="uppercase tracking-wider">Trending</span>
      </div>

      <div className="relative flex items-center overflow-x-auto no-scrollbar whitespace-nowrap pl-4 w-full">
        <div className="flex items-center gap-6 animate-marquee">
          {trends.map((item, index) => (
            <Link
              key={item.id}
              href={`/article/${item.id}`}
              className="flex items-center gap-2 hover:text-brand-500 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-all duration-300"
            >
              <span className="text-brand-500/50 font-bold"># {index + 1}</span>
              <span className="truncate max-w-[200px] sm:max-w-xs">{item.representative_title}</span>
              <span className="text-[10px] bg-brand-500/10 text-brand-600 dark:text-brand-400 px-1.5 py-0.5 rounded-lg shrink-0">
                {item.article_count} sources
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
