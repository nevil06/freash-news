import { createClient } from '@/lib/supabase/server'
import ArticleFeed from '@/components/news/ArticleFeed'
import TrendingBar from '@/components/news/TrendingBar'
import { MOCK_SUMMARIES } from '@/lib/mock-data'

export const dynamic = 'force-dynamic'

interface CategoryPageProps {
  params: {
    category: string
  }
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const category = decodeURIComponent(params.category).toLowerCase()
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
    
    summaries = data || []
  } catch (error) {
    console.error('Error fetching summaries for category page:', error)
    summaries = []
  }

  // Fallback to high-fidelity mocks if empty database
  const activeSummaries = summaries.length > 0 ? summaries : MOCK_SUMMARIES

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-20">
      
      {/* Intro Header */}
      <div className="space-y-2 mt-4">
        <h1 className="text-4xl font-extrabold tracking-tight font-display bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-650 dark:from-white dark:via-slate-200 dark:to-indigo-400 bg-clip-text text-transparent sm:text-5xl capitalize">
          {category} News Intelligence
        </h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 max-w-2xl leading-relaxed">
          Indian-centric news intelligence simplified. Get unbiased, 60-word summaries validated by multiple distinct sources in your regional language.
        </p>
      </div>

      {/* Hot topics ribbon */}
      <TrendingBar />

      {/* Feed Area */}
      <div className="pt-2">
        <ArticleFeed initialSummaries={activeSummaries} userInterests={interests} initialCategory={category} />
      </div>

    </div>
  )
}
