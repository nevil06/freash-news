import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabaseAdmin } from './supabase/admin'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

/**
 * Calculate verification score based on how many sources from each tier
 * are reporting the same story.
 * 
 * Scoring formula:
 * - Each Tier 1 source (Reuters, AP, BBC) = 40 points
 * - Each Tier 2 source (NDTV, ET, HT) = 20 points
 * - Each Tier 3 source (blogs, aggregators) = 5 points
 * - Recency bonus (if reported within 1hr of first report) = 10 points
 * - Capped at 100
 */
export function calculateVerificationScore(sourceTierBreakdown: {
  tier1: number
  tier2: number
  tier3: number
  hasRecentReport?: boolean
}): number {
  const raw =
    (sourceTierBreakdown.tier1 * 40) +
    (sourceTierBreakdown.tier2 * 20) +
    (sourceTierBreakdown.tier3 * 5) +
    (sourceTierBreakdown.hasRecentReport ? 10 : 0)

  return Math.min(100, raw)
}

/**
 * Get the tier breakdown for a cluster's articles by looking up
 * each article's source in the news_sources table.
 */
export async function getSourceTierBreakdown(clusterId: string): Promise<{
  tier1: number
  tier2: number
  tier3: number
  hasRecentReport: boolean
}> {
  const { data: articles } = await supabaseAdmin
    .from('articles')
    .select('source_name, fetched_at')
    .eq('cluster_id', clusterId)

  if (!articles || articles.length === 0) {
    return { tier1: 0, tier2: 0, tier3: 0, hasRecentReport: false }
  }

  // Lookup source tiers from news_sources table
  const sourceNames = Array.from(new Set(articles.map(a => a.source_name)))
  const { data: sources } = await supabaseAdmin
    .from('news_sources')
    .select('name, reliability_tier')
    .in('name', sourceNames)

  const tierMap = new Map<string, number>()
  sources?.forEach(s => tierMap.set(s.name, s.reliability_tier))

  let tier1 = 0, tier2 = 0, tier3 = 0
  const uniqueSources = new Set<string>()

  for (const article of articles) {
    if (uniqueSources.has(article.source_name)) continue
    uniqueSources.add(article.source_name)

    const tier = tierMap.get(article.source_name) || 3 // Default to tier 3 if not in registry
    switch (tier) {
      case 1: tier1++; break
      case 2: tier2++; break
      case 3: tier3++; break
    }
  }

  // Check if any article was published within the last hour
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString()
  const hasRecentReport = articles.some(a => a.fetched_at > oneHourAgo)

  return { tier1, tier2, tier3, hasRecentReport }
}

/**
 * Detect contradictions between articles in the same cluster
 * by asking Gemini to compare key facts.
 */
export async function detectContradictions(
  articles: Array<{ title: string; description?: string; source_name: string }>
): Promise<{ contradicts: boolean; conflict_detail: string } | null> {
  if (articles.length < 2 || !process.env.GEMINI_API_KEY) return null

  // Only compare the first 2 most different articles to save API calls
  const article1 = articles[0]
  const article2 = articles[articles.length - 1]

  const model = genAI.getGenerativeModel({
    model: 'gemini-2.0-flash',
  })

  const prompt = `Compare these two news reports about the same event. Do they contradict each other on any key facts (numbers, outcomes, names, dates)?

Article 1 (${article1.source_name}):
Title: ${article1.title}
Content: ${article1.description || 'N/A'}

Article 2 (${article2.source_name}):
Title: ${article2.title}
Content: ${article2.description || 'N/A'}

Return ONLY valid JSON, no markdown:
{ "contradicts": true/false, "conflict_detail": "brief description of the contradiction or 'No contradiction found'" }`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) return null
    return JSON.parse(jsonMatch[0])
  } catch (error) {
    console.error('Contradiction detection failed:', error)
    return null
  }
}

/**
 * Calculate fake news risk score based on heuristics.
 * This is NOT definitive — just flags articles for manual review.
 * 
 * Signals:
 * - Only 1 source after 2+ hours: +30 points
 * - Source is Tier 3 only: +20 points
 * - Headline contains emotional manipulation words: +25 points
 * - Very short or no description: +15 points
 * - Excessive capitalization in headline: +10 points
 */
export function calculateFakeNewsRisk(article: {
  source_name: string
  title: string
  description?: string
  cluster_article_count: number
  hours_since_published: number
  source_tier: number
}): number {
  let score = 0

  // Single source after 2+ hours
  if (article.cluster_article_count <= 1 && article.hours_since_published >= 2) {
    score += 30
  }

  // Only from low-tier source
  if (article.source_tier === 3 && article.cluster_article_count <= 1) {
    score += 20
  }

  // Emotional manipulation words in headline
  const clickbaitWords = [
    'SHOCKING', 'BREAKING', 'EXPOSED', 'You won\'t believe',
    'ALERT', 'URGENT', 'SCANDAL', 'BUSTED', 'REVEALED',
    'MUST SEE', 'EXPLOSIVE', 'BOMBSHELL',
  ]
  const titleUpper = article.title.toUpperCase()
  const clickbaitCount = clickbaitWords.filter(w => titleUpper.includes(w)).length
  if (clickbaitCount > 0) {
    score += Math.min(25, clickbaitCount * 10)
  }

  // Very short or empty description
  if (!article.description || article.description.length < 50) {
    score += 15
  }

  // Excessive capitalization (more than 40% caps in title)
  const capsRatio = (article.title.match(/[A-Z]/g) || []).length / article.title.length
  if (capsRatio > 0.4 && article.title.length > 10) {
    score += 10
  }

  return Math.min(100, score)
}

/**
 * Run the full verification pipeline on a cluster:
 * 1. Get source tier breakdown
 * 2. Calculate verification score
 * 3. Check for contradictions (if 2+ sources)
 * 4. Update the cluster in the database
 */
export async function verifyCluster(clusterId: string): Promise<{
  verificationScore: number
  hasContradiction: boolean
  tierBreakdown: { tier1: number; tier2: number; tier3: number }
}> {
  // Step 1: Get tier breakdown
  const breakdown = await getSourceTierBreakdown(clusterId)

  // Step 2: Calculate verification score
  const verificationScore = calculateVerificationScore(breakdown)

  // Step 3: Check contradictions (only if multiple sources)
  let hasContradiction = false
  if (breakdown.tier1 + breakdown.tier2 + breakdown.tier3 >= 2) {
    const { data: articles } = await supabaseAdmin
      .from('articles')
      .select('title, description, source_name')
      .eq('cluster_id', clusterId)
      .limit(5)

    if (articles && articles.length >= 2) {
      const contradictionResult = await detectContradictions(articles)
      if (contradictionResult?.contradicts) {
        hasContradiction = true
      }
    }
  }

  // Step 4: Update cluster
  await supabaseAdmin
    .from('article_clusters')
    .update({
      credibility_score: verificationScore,
      has_contradiction: hasContradiction,
      source_tier_breakdown: {
        tier1: breakdown.tier1,
        tier2: breakdown.tier2,
        tier3: breakdown.tier3,
      },
    })
    .eq('id', clusterId)

  return {
    verificationScore,
    hasContradiction,
    tierBreakdown: {
      tier1: breakdown.tier1,
      tier2: breakdown.tier2,
      tier3: breakdown.tier3,
    },
  }
}
