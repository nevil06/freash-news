import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabaseAdmin } from './supabase/admin'
import { verifyCluster } from './verification-engine'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

// Step 1: Generate embeddings for new articles
export async function generateEmbeddings() {
  if (!process.env.GEMINI_API_KEY) {
    console.log('No GEMINI_API_KEY found, skipping embeddings generation.')
    return 0
  }

  // Get articles that don't have embeddings yet
  const { data: articles, error } = await supabaseAdmin
    .from('articles')
    .select('id, title')
    .is('embedding', null)
    .limit(50) // Process in batches to avoid hitting Gemini free tier rate limits

  if (error) {
    console.error('Error fetching articles for embeddings:', error)
    return 0
  }

  if (!articles || articles.length === 0) return 0

  const model = genAI.getGenerativeModel({ model: 'text-embedding-004' })
  let processed = 0

  for (const article of articles) {
    try {
      const result = await model.embedContent(article.title)
      const embedding = result.embedding.values

      const { error: updateError } = await supabaseAdmin
        .from('articles')
        .update({ embedding })
        .eq('id', article.id)

      if (updateError) {
        console.error(`Error saving embedding for article ${article.id}:`, updateError)
      } else {
        processed++
      }

      // Rate limiting: wait 150ms between requests on free tier
      await new Promise(resolve => setTimeout(resolve, 150))
    } catch (error) {
      console.error(`Embedding failed for article ${article.id}:`, error)
    }
  }

  return processed
}

// Step 2: Cluster similar articles together
export async function clusterArticles() {
  // Get unprocessed articles that have embeddings
  const { data: articles, error } = await supabaseAdmin
    .from('articles')
    .select('id, title, source_name, category, embedding')
    .eq('is_processed', false)
    .not('embedding', 'is', null)

  if (error) {
    console.error('Error fetching articles for clustering:', error)
    return 0
  }

  if (!articles || articles.length === 0) return 0

  const SIMILARITY_THRESHOLD = 0.85
  let clustersCreated = 0

  // Track articles processed in this run to avoid reprocessing them
  const processedIds = new Set<string>()

  for (const article of articles) {
    if (processedIds.has(article.id)) continue

    // Find similar articles using our Supabase RPC function (which uses pgvector's <=> operator)
    const { data: similar, error: rpcError } = await supabaseAdmin.rpc(
      'find_similar_articles',
      {
        query_embedding: article.embedding,
        similarity_threshold: SIMILARITY_THRESHOLD,
        match_count: 20
      }
    )

    if (rpcError) {
      console.error('RPC find_similar_articles error:', rpcError)
      continue
    }

    // Filter out articles that have already been clustered in this run
    const unclusteredSimilar = (similar || []).filter((s: any) => !processedIds.has(s.id))

    if (unclusteredSimilar && unclusteredSimilar.length > 0) {
      // Check if any similar article already has an active cluster_id associated with it
      const existingClusterId = unclusteredSimilar.find((s: any) => s.cluster_id)?.cluster_id

      if (existingClusterId) {
        // Add current article to the existing cluster
        const { error: updateError } = await supabaseAdmin
          .from('articles')
          .update({ cluster_id: existingClusterId, is_processed: true })
          .eq('id', article.id)

        if (updateError) {
          console.error(`Error updating article ${article.id} with existing cluster:`, updateError)
          continue
        }

        processedIds.add(article.id)

        // Increment count in cluster
        const totalCount = unclusteredSimilar.length + 1
        await supabaseAdmin
          .from('article_clusters')
          .update({
            article_count: totalCount
          })
          .eq('id', existingClusterId)

        // Run full verification pipeline on the cluster
        await verifyCluster(existingClusterId)
      } else {
        // Create a new cluster
        const { data: cluster, error: insertError } = await supabaseAdmin
          .from('article_clusters')
          .insert({
            representative_title: article.title,
            article_count: unclusteredSimilar.length + 1,
            category: article.category,
            credibility_score: 0, // Will be set by verifyCluster below
          })
          .select('id')
          .single()

        if (insertError) {
          console.error('Error creating new cluster:', insertError)
          continue
        }

        if (cluster) {
          const allIds = [article.id, ...unclusteredSimilar.map((s: any) => s.id)]
          
          const { error: clusterUpdateError } = await supabaseAdmin
            .from('articles')
            .update({ cluster_id: cluster.id, is_processed: true })
            .in('id', allIds)

          if (clusterUpdateError) {
            console.error('Error assigning articles to new cluster:', clusterUpdateError)
            continue
          }

          allIds.forEach(id => processedIds.add(id))
          
          // Run full verification pipeline on the new cluster
          await verifyCluster(cluster.id)
          clustersCreated++
        }
      }
    } else {
      // No similar articles found - create a single-article cluster
      const { data: cluster, error: singleInsertError } = await supabaseAdmin
        .from('article_clusters')
        .insert({
          representative_title: article.title,
          article_count: 1,
          category: article.category,
          credibility_score: 0, // Will be set by verifyCluster below
        })
          .select('id')
          .single()

      if (singleInsertError) {
        console.error('Error creating single article cluster:', singleInsertError)
        continue
      }

      if (cluster) {
        const { error: singleUpdateError } = await supabaseAdmin
          .from('articles')
          .update({ cluster_id: cluster.id, is_processed: true })
          .eq('id', article.id)

        if (singleUpdateError) {
          console.error(`Error updating single article ${article.id}:`, singleUpdateError)
          continue
        }

        processedIds.add(article.id)
        
        // Run full verification pipeline on the new single cluster
        await verifyCluster(cluster.id)
        clustersCreated++
      }
    }
  }

  return clustersCreated
}
