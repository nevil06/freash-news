import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { getBlendedRecommendations, getTrendingArticles } from '@/lib/recommendation-engine'

export const dynamic = 'force-dynamic'

/**
 * GET /api/recommendations?limit=20
 * 
 * Returns personalized article recommendations for authenticated users,
 * or trending articles for anonymous/new users.
 * 
 * Response: { articles: [...], personalized: boolean, interactionCount: number }
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '20'), 50)

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  try {
    let articleIds: string[] = []
    let personalized = false
    let interactionCount = 0

    if (user) {
      // Check interaction count to decide personalized vs trending
      const { count } = await supabaseAdmin
        .from('user_interactions')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      interactionCount = count || 0

      if (interactionCount >= 10) {
        // User has enough data for personalized recommendations
        articleIds = await getBlendedRecommendations(user.id, limit)
        personalized = articleIds.length > 0
      }
    }

    // Fallback to trending if not personalized or no results
    if (!personalized || articleIds.length === 0) {
      articleIds = await getTrendingArticles(limit)
      personalized = false
    }

    // Fetch full article data with summaries
    if (articleIds.length === 0) {
      // Absolute fallback: just get recent summaries
      const { data: summaries } = await supabaseAdmin
        .from('summaries')
        .select(`
          *,
          article_clusters (
            id, representative_title, article_count,
            credibility_score, category, created_at
          )
        `)
        .order('created_at', { ascending: false })
        .limit(limit)

      return NextResponse.json({
        articles: summaries || [],
        personalized: false,
        interactionCount,
      })
    }

    // Get cluster IDs from recommended articles
    const { data: articles } = await supabaseAdmin
      .from('articles')
      .select('cluster_id')
      .in('id', articleIds)

    const clusterIds = Array.from(new Set(
      articles?.map(a => a.cluster_id).filter(Boolean) || []
    ))

    // Fetch summaries for these clusters
    const { data: summaries } = await supabaseAdmin
      .from('summaries')
      .select(`
        *,
        article_clusters (
          id, representative_title, article_count,
          credibility_score, category, created_at,
          has_contradiction, source_tier_breakdown
        )
      `)
      .in('cluster_id', clusterIds.length > 0 ? clusterIds : ['none'])
      .order('created_at', { ascending: false })
      .limit(limit)

    return NextResponse.json({
      articles: summaries || [],
      personalized,
      interactionCount,
    })
  } catch (error: any) {
    console.error('Recommendations API error:', error)

    // Graceful fallback on any error
    const { data: fallback } = await supabaseAdmin
      .from('summaries')
      .select(`
        *,
        article_clusters (
          id, representative_title, article_count,
          credibility_score, category, created_at
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    return NextResponse.json({
      articles: fallback || [],
      personalized: false,
      interactionCount: 0,
      error: 'Recommendation engine error, showing recent articles',
    })
  }
}
