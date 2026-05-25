'use client'

import { useState, useEffect } from 'react'
import ArticleCard from './ArticleCard'
import CategoryTabs from './CategoryTabs'
import Skeleton from '../ui/Skeleton'
import { createClient } from '@/lib/supabase/client'
import { Search, Sparkles, TrendingUp } from 'lucide-react'
import { useToast } from '../ui/Toast'

interface ArticleFeedProps {
  initialSummaries: any[]
  userInterests?: string[]
  initialCategory?: string
}

export default function ArticleFeed({ 
  initialSummaries, 
  userInterests = [], 
  initialCategory = 'all' 
}: ArticleFeedProps) {
  const [summaries, setSummaries] = useState<any[]>(initialSummaries)
  const [activeCategory, setActiveCategory] = useState(initialCategory)
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [personalized, setPersonalized] = useState(false)
  const [interactionCount, setInteractionCount] = useState(0)
  const [toastShown, setToastShown] = useState(false)
  
  const { addToast } = useToast()
  const isMockFallback = summaries.some((s) => s.id?.startsWith('mock-'))
  const [hasMore, setHasMore] = useState(!isMockFallback && initialSummaries.length === 20)
  
  const supabase = createClient()

  // Filter summaries locally based on category, search, and user interests
  const filteredSummaries = summaries.filter((summary) => {
    // 1. Category check
    const clusterCategory = summary.article_clusters?.category || summary.tags?.[0] || 'india'
    const categoryMatch = activeCategory === 'all' || clusterCategory.toLowerCase() === activeCategory.toLowerCase()

    // 2. Search check
    const searchLower = searchQuery.toLowerCase()
    const searchMatch = !searchQuery || 
      summary.headline.toLowerCase().includes(searchLower) ||
      summary.summary.toLowerCase().includes(searchLower) ||
      (summary.why_it_matters && summary.why_it_matters.toLowerCase().includes(searchLower))

    return categoryMatch && searchMatch
  })

  // Fetch summaries dynamically when category changes or for pagination
  const fetchSummaries = async (pageNum: number, reset: boolean = false) => {
    if (isMockFallback) return // Bypassing DB during mock fallback

    setLoading(true)
    try {
      if (activeCategory === 'all') {
        // Recommendations API fetches personalized or trending articles
        const res = await fetch(`/api/recommendations?limit=${pageNum * 20}`)
        if (res.ok) {
          const data = await res.json()
          const dataArticles = data.articles || []
          
          setPersonalized(data.personalized || false)
          setInteractionCount(data.interactionCount || 0)

          if (data.personalized && !toastShown) {
            addToast('Your personalized For You feed is active!', 'success')
            setToastShown(true)
          }

          if (reset) {
            setSummaries(dataArticles)
          } else {
            setSummaries((prev) => {
              const existingIds = new Set(prev.map(p => p.id))
              const newItems = dataArticles.filter((d: any) => !existingIds.has(d.id))
              return [...prev, ...newItems]
            })
          }
          setHasMore(dataArticles.length === pageNum * 20)
        } else {
          throw new Error('Recommendations API failed')
        }
      } else {
        // Query by category directly from database
        let query = supabase
          .from('summaries')
          .select(`
            *,
            article_clusters!inner (
              id, representative_title, article_count, 
              credibility_score, category, created_at
            )
          `)
          .eq('article_clusters.category', activeCategory)
          .order('created_at', { ascending: false })

        // Pagination
        const from = (pageNum - 1) * 20
        const to = from + 19
        query = query.range(from, to)

        const { data, error } = await query

        if (error) throw error

        if (data) {
          if (reset) {
            setSummaries(data)
          } else {
            setSummaries((prev) => {
              const existingIds = new Set(prev.map(p => p.id))
              const newItems = data.filter(d => !existingIds.has(d.id))
              return [...prev, ...newItems]
            })
          }
          setHasMore(data.length === 20)
        }
      }
    } catch (error) {
      console.error('Error fetching summaries:', error)
    } finally {
      setLoading(false)
    }
  }

  // Trigger recommendations fetch when component loads
  useEffect(() => {
    if (!isMockFallback && activeCategory === 'all') {
      fetchSummaries(1, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory])

  const handleCategoryChange = (catId: string) => {
    setActiveCategory(catId)
    setPage(1)
    if (!isMockFallback) {
      fetchSummaries(1, true)
    }
  }

  const handleLoadMore = () => {
    const nextPage = page + 1
    setPage(nextPage)
    fetchSummaries(nextPage)
  }

  return (
    <div className="space-y-6">
      
      {/* Category selector + Search row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Scrollable Category Tabs */}
        <div className="flex-grow max-w-3xl">
          <CategoryTabs activeCategory={activeCategory} onChange={handleCategoryChange} />
        </div>

        {/* Premium search bar — Architectural Ledger input style */}
        <div className="relative w-full md:w-80 shrink-0 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-brand-500 w-4 h-4 transition-colors duration-300" />
          <input
            type="text"
            placeholder="Search stories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-surface-container-lowest dark:bg-surface-container border border-slate-200/40 dark:border-slate-700/30 rounded-xl text-slate-800 dark:text-white placeholder-slate-400 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400/50 transition-all duration-300"
          />
        </div>

      </div>

      {/* Personalized AI banner (if user has interests selected) */}
      {personalized && activeCategory === 'all' ? (
        <div className="p-4 bg-saffron-500/10 border border-saffron-500/20 rounded-2xl flex items-center gap-3 animate-fade-in">
          <div className="p-2.5 bg-saffron-500 text-white rounded-xl shadow-lg shadow-saffron-500/20">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Personalized "For You" Feed Active</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-semibold">
              Prioritizing stories based on your reading interactions and onboarding interests ({userInterests.join(', ') || 'General'}).
            </p>
          </div>
        </div>
      ) : userInterests.length > 0 && activeCategory === 'all' ? (
        <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl flex items-center gap-3">
          <div className="p-2.5 bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-500/20">
            <TrendingUp className="w-4 h-4 animate-pulse-glow" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Trending Feed ({interactionCount}/10 interactions)</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 font-semibold">
              Read {10 - interactionCount} more articles to unlock your personalized feed! Currently showing trending news.
            </p>
          </div>
        </div>
      ) : null}

      {/* Grid of articles */}
      {filteredSummaries.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSummaries.map((summary, index) => (
            <div
              key={summary.id}
              className="animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <ArticleCard summary={summary} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 glass border border-slate-200/30 dark:border-slate-700/30 rounded-2xl p-8 space-y-3">
          <p className="text-slate-500 dark:text-slate-400 font-semibold">
            {loading ? 'Fetching fresh news clusters...' : 'No articles matching search query found.'}
          </p>
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
          {[1, 2, 3].map((s) => (
            <div key={s} className="border border-slate-200/30 dark:border-slate-700/30 bg-surface-container-lowest dark:bg-surface-container rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <Skeleton className="h-5 w-16" />
                <Skeleton className="h-5 w-24" />
              </div>
              <Skeleton className="h-6 w-3/4" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </div>
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Load More Button */}
      {hasMore && !loading && filteredSummaries.length > 0 && (
        <div className="flex justify-center pt-8">
          <button
            onClick={handleLoadMore}
            className="px-6 py-3 bg-surface-container-lowest dark:bg-surface-container border border-slate-200/40 dark:border-slate-700/30 hover:border-brand-400/30 dark:hover:border-brand-400/20 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs active:scale-[0.98] transition-all duration-300"
          >
            Load More Stories
          </button>
        </div>
      )}

    </div>
  )
}
