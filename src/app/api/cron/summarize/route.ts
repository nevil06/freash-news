import { NextRequest, NextResponse } from 'next/server'
import { generateEmbeddings, clusterArticles } from '@/lib/deduplicator'
import { summarizeUnsummarizedClusters } from '@/lib/summarizer'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  if (
    process.env.NODE_ENV === 'production' &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('Starting summarize pipeline execution...')
    
    // Step 1: Generate embeddings for new raw articles
    console.log('Generating text embeddings...')
    const embedded = await generateEmbeddings()
    console.log(`Generated embeddings for ${embedded} articles.`)
    
    // Step 2: Cluster similar articles into representative events
    console.log('Clustering articles...')
    const clustered = await clusterArticles()
    console.log(`Clustered articles into ${clustered} clusters.`)
    
    // Step 3: Summarize newly created clusters
    console.log('Summarizing article clusters...')
    const summarized = await summarizeUnsummarizedClusters()
    console.log(`Successfully summarized ${summarized} clusters.`)

    return NextResponse.json({
      success: true,
      embedded,
      clustered,
      summarized,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Summarize cron pipeline error:', error)
    return NextResponse.json({ error: 'Pipeline failed', details: error.message }, { status: 500 })
  }
}
