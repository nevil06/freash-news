'use client'

import { formatDistanceToNow } from 'date-fns'
import Link from 'next/link'
import Card from '../ui/Card'
import Badge from '../ui/Badge'
import CredibilityBadge from './CredibilityBadge'
import { Calendar, Globe2, BookOpen, ArrowUpRight } from 'lucide-react'

interface ArticleCardProps {
  summary: {
    id: string
    headline: string
    summary: string
    why_it_matters: string
    created_at: string
    sentiment: string
    tags: string[]
    sources: string[]
    article_clusters?: {
      id: string
      article_count: number
      credibility_score: number
      category: string
    }
  }
}

export default function ArticleCard({ summary }: ArticleCardProps) {
  const cluster = summary.article_clusters
  const credibility = cluster?.credibility_score || 25
  const count = cluster?.article_count || 1
  const category = cluster?.category || summary.tags?.[0] || 'general'

  // Estimate read time
  const wordCount = summary.summary.split(/\s+/).length
  const readTimeMin = Math.max(1, Math.round(wordCount / 200))

  return (
    <Card hoverEffect={true} glass={true} className="flex flex-col h-full group">
      
      {/* Header Info */}
      <div className="p-6 pb-4 flex-grow space-y-4">
        
        {/* Row with Tag, Source Count & Trust Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="primary">
            {category}
          </Badge>
          <div className="flex items-center gap-2">
            <CredibilityBadge score={credibility} />
          </div>
        </div>

        {/* Headline — Editorial typographic treatment */}
        <Link href={`/article/${cluster?.id || summary.id}`} className="block group/link">
          <h3 className="text-lg font-bold font-display text-slate-800 dark:text-slate-100 group-hover/link:text-brand-600 dark:group-hover/link:text-brand-400 transition-colors duration-300 leading-snug flex items-start gap-1.5">
            <span>{summary.headline}</span>
            <ArrowUpRight className="w-4 h-4 mt-0.5 shrink-0 opacity-0 group-hover/link:opacity-100 transition-all duration-300 transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
          </h3>
        </Link>

        {/* Curated Summary Text */}
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-3">
          {summary.summary}
        </p>

        {/* Why it Matters highlight box — Tonal layering instead of border */}
        {summary.why_it_matters && (
          <div className="p-3.5 bg-brand-50/60 dark:bg-brand-950/30 border-l-2 border-brand-500 rounded-r-xl">
            <p className="text-[10px] font-bold text-brand-700 dark:text-brand-400 uppercase tracking-wider mb-1">Why it matters</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {summary.why_it_matters}
            </p>
          </div>
        )}

      </div>

      {/* Footer Info — Tonal separation */}
      <div className="px-6 py-3.5 bg-surface-container-low dark:bg-surface-container border-t border-slate-100/40 dark:border-slate-700/20 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 font-semibold mt-auto gap-4">
        
        {/* Source citation */}
        <div className="flex items-center gap-1.5 min-w-0 shrink">
          <Globe2 className="w-3.5 h-3.5 text-brand-400 shrink-0" />
          <span className="truncate">
            {summary.sources?.join(', ') || 'Various Sources'}
          </span>
        </div>

        {/* Time Ago and Duration */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>
              {formatDistanceToNow(new Date(summary.created_at), { addSuffix: true })
                .replace('about ', '')
                .replace('almost ', '')}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span>{readTimeMin} min</span>
          </div>
        </div>

      </div>

    </Card>
  )
}
