'use client'

import { useState, useEffect } from 'react'
import CredibilityBadge from './CredibilityBadge'
import Badge from '../ui/Badge'
import Button from '../ui/Button'
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '@/lib/translator'
import { Calendar, Globe2, BookOpen, Share2, ArrowLeft, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { trackView, trackRead, trackShare } from '@/lib/interaction-tracker'

interface ArticleDetailProps {
  initialSummary: {
    id: string
    cluster_id: string
    headline: string
    summary: string
    why_it_matters: string
    sentiment: string
    bias_flag: boolean
    tags: string[]
    sources: string[]
    created_at: string
  }
  cluster: {
    id: string
    representative_title: string
    article_count: number
    credibility_score: number
    category: string
  }
  sourcesList: Array<{
    id: string
    source_name: string
    source_url: string
    title: string
    published_at: string
  }>
  userLanguage?: string
}

export default function ArticleDetail({
  initialSummary,
  cluster,
  sourcesList,
  userLanguage = 'english',
}: ArticleDetailProps) {
  const [activeLang, setActiveLang] = useState<string>(userLanguage)
  const [headline, setHeadline] = useState(initialSummary.headline)
  const [summaryText, setSummaryText] = useState(initialSummary.summary)
  const [whyItMatters, setWhyItMatters] = useState(initialSummary.why_it_matters)
  const [translating, setTranslating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const articleId = sourcesList[0]?.id

  useEffect(() => {
    if (!articleId || articleId.startsWith('mock-')) return

    // Track implicit view immediately on mount
    trackView(articleId)

    // Track implicit read if user stays 30+ seconds
    const timer = setTimeout(() => {
      trackRead(articleId)
    }, 30000)

    return () => clearTimeout(timer)
  }, [articleId])

  const handleLanguageChange = async (langCode: string) => {
    if (langCode === activeLang) return
    
    setError(null)
    setActiveLang(langCode)

    if (langCode === 'english') {
      setHeadline(initialSummary.headline)
      setSummaryText(initialSummary.summary)
      setWhyItMatters(initialSummary.why_it_matters)
      return
    }

    setTranslating(true)
    try {
      const res = await fetch('/api/news/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          summaryId: initialSummary.id,
          language: langCode,
        }),
      })

      const data = await res.json()

      if (res.ok && data.headline) {
        setHeadline(data.headline)
        setSummaryText(data.summary)
        setWhyItMatters(data.why_it_matters)
      } else {
        throw new Error(data.error || 'Failed to translate summary.')
      }
    } catch (err: any) {
      console.error(err)
      setError(`Could not load ${langCode} translation. Showing English instead.`)
      setActiveLang('english')
      setHeadline(initialSummary.headline)
      setSummaryText(initialSummary.summary)
      setWhyItMatters(initialSummary.why_it_matters)
    } finally {
      setTranslating(false)
    }
  }

  const handleShare = () => {
    if (articleId && !articleId.startsWith('mock-')) {
      trackShare(articleId)
    }
    if (navigator.share) {
      navigator.share({
        title: headline,
        text: summaryText,
        url: window.location.href,
      })
    } else {
      navigator.clipboard.writeText(window.location.href)
      alert('Link copied to clipboard!')
    }
  }

  // Sentiment Color Mapping
  const sentimentColors = {
    positive: 'bg-green-500/10 text-green-600 border-green-500/20',
    negative: 'bg-red-500/10 text-red-600 border-red-500/20',
    neutral: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border-slate-200/50 dark:border-slate-800/50',
    mixed: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20',
  }

  return (
    <div className="max-w-4xl mx-auto py-4 space-y-6">
      
      {/* Back Button */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-slate-500 hover:text-indigo-500 text-xs font-semibold transition-colors duration-300"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Stories</span>
      </Link>

      {/* Main Glassmorphic Wrapper */}
      <div className="bg-white/70 dark:bg-slate-900/70 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        
        {/* Category, Trust Badge & Sentiment Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/50 pb-5">
          <div className="flex items-center gap-2">
            <Badge variant="primary" className="uppercase font-extrabold tracking-wider text-[9.5px]">
              {cluster.category || 'news'}
            </Badge>
            <span className="text-[10px] px-2 py-0.5 rounded-full border font-bold uppercase tracking-wide bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
              {sourcesList.length} distinct {sourcesList.length === 1 ? 'source' : 'sources'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <CredibilityBadge score={cluster.credibility_score} />
            <span className={`inline-flex items-center border rounded-full px-2.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider ${sentimentColors[initialSummary.sentiment as keyof typeof sentimentColors] || sentimentColors.neutral}`}>
              {initialSummary.sentiment} sentiment
            </span>
          </div>
        </div>

        {/* Translation Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-slate-50 dark:bg-slate-950/30 rounded-2xl border border-slate-100 dark:border-slate-800/30">
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400 ml-1">
            Read in regional languages:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => handleLanguageChange('english')}
              disabled={translating}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeLang === 'english'
                  ? 'bg-indigo-500 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              English
            </button>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang)}
                disabled={translating}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all capitalize ${
                  activeLang === lang
                    ? 'bg-indigo-500 text-white shadow-sm'
                    : 'bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl text-center font-semibold">
            {error}
          </div>
        )}

        {/* Headline & Summary */}
        <div className={`space-y-6 transition-all duration-300 ${translating ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
          <h2 className="text-3xl font-extrabold tracking-tight font-display text-slate-800 dark:text-white leading-tight">
            {headline}
          </h2>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>{new Date(initialSummary.created_at).toLocaleDateString('en-IN', { dateStyle: 'long' })}</span>
            </div>
            <div className="flex items-center gap-1">
              <BookOpen className="w-4 h-4 text-slate-400" />
              <span>{Math.max(1, Math.round(initialSummary.summary.split(/\s+/).length / 200))} min read</span>
            </div>
          </div>

          {/* AI Disclaimer */}
          <div className="p-4 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 rounded-2xl shadow-inner">
            <h4 className="text-xs font-extrabold uppercase text-slate-500 tracking-wider mb-2">Verified AI Summary</h4>
            <p className="text-base text-slate-700 dark:text-slate-250 leading-relaxed font-semibold">
              {summaryText}
            </p>
          </div>

          {/* Why it Matters Block */}
          {whyItMatters && (
            <div className="p-4 bg-indigo-500/5 dark:bg-indigo-500/10 border-l-4 border-indigo-500 rounded-r-2xl space-y-1">
              <h4 className="text-xs font-extrabold uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">Why it matters to Indians</h4>
              <p className="text-sm font-semibold text-slate-750 dark:text-slate-300 leading-relaxed">
                {whyItMatters}
              </p>
            </div>
          )}

          {/* Bias Alert */}
          {initialSummary.bias_flag && (
            <div className="p-4 bg-red-500/5 border-l-4 border-red-500 rounded-r-2xl flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <h4 className="text-xs font-extrabold uppercase text-red-600 dark:text-red-400 tracking-wider">Bias Warning</h4>
                <p className="text-xs text-slate-600 dark:text-slate-350 leading-relaxed font-semibold">
                  Our analysis indicates a high degree of subjective bias, framing, or incomplete facts among the source reports. Please read with critical awareness.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Share Button Row */}
        <div className="pt-2 flex justify-end">
          <Button variant="outline" size="sm" onClick={handleShare} className="flex items-center gap-2">
            <Share2 className="w-4 h-4" />
            <span>Share Story</span>
          </Button>
        </div>

      </div>

      {/* Sources List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold font-display text-slate-800 dark:text-slate-200">
          Source References ({sourcesList.length})
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {sourcesList.map((src) => (
            <a
              key={src.id}
              href={src.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white/40 dark:bg-slate-900/40 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl p-4 hover:border-indigo-500/30 transition-all duration-300 flex flex-col justify-between hover:shadow-lg active:scale-99"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-indigo-500">{src.source_name}</span>
                  <span className="text-[10px] text-slate-400">
                    {formatDistanceToNow(new Date(src.published_at), { addSuffix: true })}
                  </span>
                </div>
                <h4 className="text-sm font-semibold text-slate-850 dark:text-slate-200 line-clamp-2 leading-snug">
                  {src.title}
                </h4>
              </div>
              <div className="mt-3 flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-indigo-500 uppercase tracking-wide pt-2 border-t border-slate-100 dark:border-slate-850">
                <Globe2 className="w-3.5 h-3.5" />
                <span>Visit original site ↗</span>
              </div>
            </a>
          ))}
        </div>
      </div>

    </div>
  )
}
