import { NextRequest, NextResponse } from 'next/server'
import { fetchAllFeeds, fetchFromNewsAPI, storeArticles, RSS_FEEDS } from '@/lib/news-fetcher'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  // Verify the request is from Vercel Cron or manual debug (security)
  const authHeader = request.headers.get('authorization')
  if (
    process.env.NODE_ENV === 'production' &&
    authHeader !== `Bearer ${process.env.CRON_SECRET}`
  ) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    console.log('Starting fetch-news cron execution...')
    
    // Fetch from RSS feeds
    const rssArticles = await fetchAllFeeds(RSS_FEEDS)
    console.log(`Aggregated ${rssArticles.length} articles from RSS feeds.`)
    
    // Fetch from NewsAPI (optional)
    const newsApiArticles = await fetchFromNewsAPI()
    if (newsApiArticles.length > 0) {
      console.log(`Aggregated ${newsApiArticles.length} articles from NewsAPI.`)
    }
    
    const allArticles = [...rssArticles, ...newsApiArticles]
    const stored = await storeArticles(allArticles)

    return NextResponse.json({
      success: true,
      fetched: allArticles.length,
      stored,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Cron fetch-news execution error:', error)
    return NextResponse.json({ error: 'Pipeline failed', details: error.message }, { status: 500 })
  }
}
