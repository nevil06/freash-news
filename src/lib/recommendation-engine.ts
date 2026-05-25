import { supabaseAdmin } from './supabase/admin'

/**
 * RECOMMENDATION ENGINE
 * 
 * Combines two approaches:
 * 1. Content-based: uses pgvector to find articles similar to what user has read
 * 2. Collaborative: finds "users like me" and surfaces articles they loved
 * 
 * Falls back to trending articles when:
 * - User has < 10 interactions (cold start)
 * - Recommendation computation fails
 * - User is not logged in
 */

// ══════════════════════════════════
// INTEREST VECTOR COMPUTATION
// ══════════════════════════════════

/**
 * Compute a user's interest vector from their interactions.
 * The vector is a weighted map of { tag: score }.
 */
export async function computeInterestVector(userId: string): Promise<Record<string, number>> {
  const { data: interactions } = await supabaseAdmin
    .from('user_interactions')
    .select(`
      weight,
      article_id,
      articles!inner (
        category,
        cluster_id
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100)

  if (!interactions || interactions.length === 0) return {}

  // Also get summaries for tag data
  const clusterIds = Array.from(new Set(
    interactions
      .map((i: any) => i.articles?.cluster_id)
      .filter(Boolean)
  ))

  const { data: summaries } = await supabaseAdmin
    .from('summaries')
    .select('cluster_id, tags')
    .in('cluster_id', clusterIds.length > 0 ? clusterIds : ['none'])

  const tagMap = new Map<string, string[]>()
  summaries?.forEach((s: any) => {
    tagMap.set(s.cluster_id, s.tags || [])
  })

  // Build weighted tag scores
  const interestVector: Record<string, number> = {}

  for (const interaction of interactions) {
    const article = (interaction as any).articles
    if (!article) continue

    // Use article category
    const category = article.category || 'general'
    interestVector[category] = (interestVector[category] || 0) + interaction.weight

    // Use summary tags if available
    const tags = tagMap.get(article.cluster_id) || []
    for (const tag of tags) {
      interestVector[tag] = (interestVector[tag] || 0) + interaction.weight
    }
  }

  // Save to user profile for quick access
  await supabaseAdmin
    .from('profiles')
    .update({ interest_vector: interestVector })
    .eq('id', userId)

  return interestVector
}

// ══════════════════════════════════
// CONTENT-BASED RECOMMENDATIONS
// ══════════════════════════════════

/**
 * Find articles similar to ones the user has positively interacted with,
 * using pgvector cosine similarity on article embeddings.
 */
export async function getContentRecommendations(
  userId: string,
  limit: number = 20
): Promise<string[]> {
  // Get user's most recent positively-interacted articles (weight > 0)
  const { data: recentPositive } = await supabaseAdmin
    .from('user_interactions')
    .select('article_id')
    .eq('user_id', userId)
    .gt('weight', 0)
    .order('created_at', { ascending: false })
    .limit(5)

  if (!recentPositive || recentPositive.length === 0) return []

  // Get embeddings from these articles
  const articleIds = recentPositive.map(r => r.article_id)
  const { data: articles } = await supabaseAdmin
    .from('articles')
    .select('id, embedding')
    .in('id', articleIds)
    .not('embedding', 'is', null)
    .limit(3) // Use top 3 for similarity search

  if (!articles || articles.length === 0) return []

  // Find similar articles for each seed article
  const recommendedIds = new Set<string>()
  const seenArticles = new Set(articleIds) // Exclude already-seen articles

  for (const article of articles) {
    if (!article.embedding) continue

    const { data: similar } = await supabaseAdmin.rpc(
      'find_similar_articles',
      {
        query_embedding: article.embedding,
        similarity_threshold: 0.6,
        match_count: limit,
      }
    )

    if (similar) {
      for (const s of similar) {
        if (!seenArticles.has(s.id)) {
          recommendedIds.add(s.id)
        }
      }
    }
  }

  return Array.from(recommendedIds).slice(0, limit)
}

// ══════════════════════════════════
// COLLABORATIVE FILTERING
// ══════════════════════════════════

/**
 * Find "users like me" via Jaccard similarity on article interaction sets,
 * then surface articles they loved but I haven't seen.
 */
export async function getCollaborativeRecommendations(
  userId: string,
  limit: number = 20
): Promise<string[]> {
  // Get my article interaction set
  const { data: myInteractions } = await supabaseAdmin
    .from('user_interactions')
    .select('article_id')
    .eq('user_id', userId)
    .gt('weight', 0)

  if (!myInteractions || myInteractions.length < 3) return []

  const myArticles = new Set(myInteractions.map(i => i.article_id))

  // Find other users who interacted with similar articles
  // (Simple SQL approach: find users who share at least 2 articles with me)
  const myArticleIds = Array.from(myArticles)
  const { data: similarUsers } = await supabaseAdmin
    .from('user_interactions')
    .select('user_id')
    .in('article_id', myArticleIds.slice(0, 50)) // Limit for performance
    .gt('weight', 0)
    .neq('user_id', userId)

  if (!similarUsers || similarUsers.length === 0) return []

  // Count overlap per user
  const userOverlap: Record<string, number> = {}
  for (const su of similarUsers) {
    userOverlap[su.user_id] = (userOverlap[su.user_id] || 0) + 1
  }

  // Get top 5 similar users (most overlap)
  const topUsers = Object.entries(userOverlap)
    .filter(([, count]) => count >= 2)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([uid]) => uid)

  if (topUsers.length === 0) return []

  // Get articles those similar users loved but I haven't seen
  const { data: theirFavorites } = await supabaseAdmin
    .from('user_interactions')
    .select('article_id, weight')
    .in('user_id', topUsers)
    .gte('weight', 3) // Only strongly positive interactions
    .order('weight', { ascending: false })
    .limit(50)

  if (!theirFavorites) return []

  const recommendations: string[] = []
  for (const fav of theirFavorites) {
    if (!myArticles.has(fav.article_id) && !recommendations.includes(fav.article_id)) {
      recommendations.push(fav.article_id)
    }
    if (recommendations.length >= limit) break
  }

  return recommendations
}

// ══════════════════════════════════
// BLENDED RECOMMENDATIONS
// ══════════════════════════════════

/**
 * Blend content-based and collaborative recommendations.
 * 60% content-based, 40% collaborative.
 * Cache for 15 minutes.
 */
export async function getBlendedRecommendations(
  userId: string,
  limit: number = 20
): Promise<string[]> {
  // Check cache first
  const { data: cached } = await supabaseAdmin
    .from('recommendation_cache')
    .select('article_ids, expires_at')
    .eq('user_id', userId)
    .single()

  if (cached && new Date(cached.expires_at) > new Date()) {
    return (cached.article_ids as string[]).slice(0, limit)
  }

  // Compute fresh recommendations
  const [contentRecs, collabRecs] = await Promise.all([
    getContentRecommendations(userId, Math.ceil(limit * 0.6)),
    getCollaborativeRecommendations(userId, Math.ceil(limit * 0.4)),
  ])

  // Interleave: content, collab, content, collab...
  const blended: string[] = []
  const usedIds = new Set<string>()
  let ci = 0, ci2 = 0

  while (blended.length < limit && (ci < contentRecs.length || ci2 < collabRecs.length)) {
    // Add 3 content-based
    for (let k = 0; k < 3 && ci < contentRecs.length; ci++) {
      if (!usedIds.has(contentRecs[ci])) {
        blended.push(contentRecs[ci])
        usedIds.add(contentRecs[ci])
        k++
      }
    }
    // Add 2 collaborative
    for (let k = 0; k < 2 && ci2 < collabRecs.length; ci2++) {
      if (!usedIds.has(collabRecs[ci2])) {
        blended.push(collabRecs[ci2])
        usedIds.add(collabRecs[ci2])
        k++
      }
    }
  }

  // Cache the result
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString()
  await supabaseAdmin
    .from('recommendation_cache')
    .upsert({
      user_id: userId,
      article_ids: blended,
      computed_at: new Date().toISOString(),
      expires_at: expiresAt,
    }, { onConflict: 'user_id' })

  return blended.slice(0, limit)
}

// ══════════════════════════════════
// TRENDING FALLBACK
// ══════════════════════════════════

/**
 * Trending articles = most interactions in last 6 hours, weighted by recency.
 * Used for:
 * - New users (< 10 interactions)
 * - Logged-out users
 * - Recommendation failures
 */
export async function getTrendingArticles(limit: number = 20): Promise<string[]> {
  // Use the SQL function from the migration
  const { data: trending } = await supabaseAdmin
    .rpc('get_trending_articles', {
      hours_window: 6,
      result_limit: limit,
    })

  if (trending && trending.length > 0) {
    // Get article IDs from clusters
    const clusterIds = trending.map((t: any) => t.cluster_id)
    const { data: articles } = await supabaseAdmin
      .from('articles')
      .select('id')
      .in('cluster_id', clusterIds)
      .limit(limit)

    return articles?.map(a => a.id) || []
  }

  // Absolute fallback: most recent articles
  const { data: recent } = await supabaseAdmin
    .from('articles')
    .select('id')
    .not('cluster_id', 'is', null)
    .order('fetched_at', { ascending: false })
    .limit(limit)

  return recent?.map(a => a.id) || []
}
