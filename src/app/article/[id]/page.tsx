import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import ArticleDetail from '@/components/news/ArticleDetail'
import { MOCK_SUMMARIES, MOCK_SOURCES } from '@/lib/mock-data'

export const dynamic = 'force-dynamic'

interface ArticlePageProps {
  params: {
    id: string
  }
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const supabase = await createClient()

  // Dynamic fallback for mock articles
  if (params.id?.startsWith('mock-')) {
    const mockSummary = MOCK_SUMMARIES.find(
      (s) => s.cluster_id === params.id || s.id === params.id
    )
    if (!mockSummary) return notFound()

    const cluster = mockSummary.article_clusters
    const summary = {
      id: mockSummary.id,
      cluster_id: mockSummary.cluster_id,
      headline: mockSummary.headline,
      summary: mockSummary.summary,
      why_it_matters: mockSummary.why_it_matters,
      sentiment: mockSummary.sentiment,
      bias_flag: mockSummary.bias_flag,
      tags: mockSummary.tags,
      sources: mockSummary.sources,
      created_at: mockSummary.created_at,
    }

    const sources = MOCK_SOURCES

    let userLanguage = 'english'
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('language_preference')
          .eq('id', user.id)
          .single()
        
        if (profile?.language_preference) {
          userLanguage = profile.language_preference
        }
      }
    } catch (e) {
      console.warn('Auth check skipped in mock route:', e)
    }

    return (
      <div className="pb-16">
        <ArticleDetail
          initialSummary={summary}
          cluster={cluster}
          sourcesList={sources}
          userLanguage={userLanguage}
        />
      </div>
    )
  }

  // 1. Fetch the cluster record
  const { data: cluster, error: clusterError } = await supabase
    .from('article_clusters')
    .select('*')
    .eq('id', params.id)
    .single()

  if (clusterError || !cluster) {
    console.error('Cluster not found:', params.id, clusterError)
    return notFound()
  }

  // 2. Fetch the corresponding AI summary
  const { data: summary, error: summaryError } = await supabase
    .from('summaries')
    .select('*')
    .eq('cluster_id', params.id)
    .single()

  if (summaryError || !summary) {
    console.error('Summary not found for cluster:', params.id, summaryError)
    return notFound()
  }

  // 3. Fetch all raw articles contributing to this cluster
  const { data: sources, error: sourcesError } = await supabase
    .from('articles')
    .select('id, source_name, source_url, title, published_at')
    .eq('cluster_id', params.id)
    .order('published_at', { ascending: false })

  if (sourcesError) {
    console.error('Error loading sources list for cluster:', params.id, sourcesError)
  }

  // Try to read user profile settings for language preference
  let userLanguage = 'english'
  try {
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('language_preference')
        .eq('id', user.id)
        .single()
      
      if (profile?.language_preference) {
        userLanguage = profile.language_preference
      }
    }
  } catch (e) {
    console.warn('Auth check failed inside page route:', e)
  }

  return (
    <div className="pb-16">
      <ArticleDetail
        initialSummary={summary}
        cluster={cluster}
        sourcesList={sources || []}
        userLanguage={userLanguage}
      />
    </div>
  )
}
