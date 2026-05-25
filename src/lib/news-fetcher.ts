import Parser from 'rss-parser'
import { supabaseAdmin } from './supabase/admin'

const parser = new Parser({
  timeout: 15000, // 15 second timeout per feed
  headers: {
    'User-Agent': 'TazaKhabar/2.0 (News Aggregator; AI Platform for India)'
  }
})

export interface FeedConfig {
  url: string
  source: string
  category: string
}

export const RSS_FEEDS: FeedConfig[] = [
  // ── Indian News (General) ──
  { url: 'https://timesofindia.indiatimes.com/rssfeedstopstories.cms', source: 'Times of India', category: 'india' },
  { url: 'https://www.thehindu.com/news/national/feeder/default.rss', source: 'The Hindu', category: 'india' },
  { url: 'https://www.ndtv.com/rss/top-stories', source: 'NDTV', category: 'india' },
  { url: 'https://indianexpress.com/feed/', source: 'Indian Express', category: 'india' },
  { url: 'https://feeds.feedburner.com/ndtvnews-latest', source: 'NDTV Latest', category: 'india' },

  // ── Indian News (Business/Stocks) ──
  { url: 'https://economictimes.indiatimes.com/rssfeedstopstories.cms', source: 'Economic Times', category: 'business' },
  { url: 'https://www.livemint.com/rss/news', source: 'Livemint', category: 'business' },
  { url: 'https://www.moneycontrol.com/rss/latestnews.xml', source: 'Moneycontrol', category: 'stocks' },

  // ── Technology ──
  { url: 'https://techcrunch.com/feed/', source: 'TechCrunch', category: 'technology' },
  { url: 'https://feeds.feedburner.com/TheHackersNews', source: 'The Hacker News', category: 'technology' },
  { url: 'https://www.gadgets360.com/rss/news', source: 'Gadgets 360', category: 'technology' },

  // ── Global ──
  { url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml', source: 'NY Times World', category: 'world' },
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC World', category: 'world' },

  // ── Sports ──
  { url: 'https://sports.ndtv.com/rss/all', source: 'NDTV Sports', category: 'sports' },
  { url: 'https://www.espncricinfo.com/rss/content/story/feeds/0.xml', source: 'ESPNcricinfo', category: 'sports' },
]

export async function fetchAllFeeds(feeds: FeedConfig[]) {
  const results: any[] = []

  // Fetch feeds in parallel with batch sizes to be nice to network
  const batchSize = 4
  for (let i = 0; i < feeds.length; i += batchSize) {
    const batch = feeds.slice(i, i + batchSize)
    const batchResults = await Promise.allSettled(
      batch.map(feed => fetchSingleFeed(feed))
    )

    for (const result of batchResults) {
      if (result.status === 'fulfilled') {
        results.push(...result.value)
      } else {
        console.error('Feed fetch failed:', result.reason)
      }
    }
  }

  return results
}

async function fetchSingleFeed(feed: FeedConfig) {
  try {
    const parsed = await parser.parseURL(feed.url)
    
    return (parsed.items || []).map(item => ({
      source_name: feed.source,
      source_url: item.link || '',
      title: item.title || '',
      description: item.contentSnippet || item.content || '',
      image_url: item.enclosure?.url || extractImageFromContent(item.content) || null,
      author: item.creator || item.author || null,
      category: feed.category,
      published_at: item.isoDate || new Date().toISOString(),
    }))
  } catch (error) {
    console.error(`Error parsing feed URL: ${feed.url}`, error)
    return []
  }
}

function extractImageFromContent(content?: string): string | null {
  if (!content) return null
  const match = content.match(/<img[^>]+src="([^"]+)"/)
  return match ? match[1] : null
}

export async function fetchFromNewsAPI(): Promise<any[]> {
  const apiKey = process.env.NEWSAPI_KEY
  if (!apiKey) {
    console.log('No NEWSAPI_KEY found, skipping NewsAPI aggregation.')
    return []
  }

  try {
    const response = await fetch(
      `https://newsapi.org/v2/top-headlines?country=in&pageSize=20&apiKey=${apiKey}`
    )
    const data = await response.json()

    if (data.status !== 'ok') {
      console.error('NewsAPI responded with an error:', data)
      return []
    }

    return data.articles.map((article: any) => ({
      source_name: article.source.name,
      source_url: article.url,
      title: article.title,
      description: article.description,
      image_url: article.urlToImage || null,
      author: article.author || null,
      category: 'india',
      published_at: article.publishedAt || new Date().toISOString(),
    }))
  } catch (err) {
    console.error('Error fetching from NewsAPI:', err)
    return []
  }
}

export async function storeArticles(articles: any[]) {
  if (articles.length === 0) return 0

  // Deduplicate items in the fetched batch first
  const uniqueArticles = Array.from(
    new Map(articles.map((item) => [item.source_url, item])).values()
  ).filter((a) => a.source_url && a.title)

  if (uniqueArticles.length === 0) return 0

  // Filter out articles we already have in our Supabase DB
  const urls = uniqueArticles.map(a => a.source_url)
  
  // Supabase IN filters have limits, batch queries if urls is large
  const batchSize = 100
  const existingUrls = new Set<string>()

  for (let i = 0; i < urls.length; i += batchSize) {
    const batchUrls = urls.slice(i, i + batchSize)
    const { data: existing, error } = await supabaseAdmin
      .from('articles')
      .select('source_url')
      .in('source_url', batchUrls)

    if (error) {
      console.error('Error fetching existing urls:', error)
      throw error
    }

    existing?.forEach(e => existingUrls.add(e.source_url))
  }

  const newArticles = uniqueArticles.filter(a => !existingUrls.has(a.source_url))

  if (newArticles.length === 0) {
    console.log('No new articles to store')
    return 0
  }

  const { error } = await supabaseAdmin
    .from('articles')
    .insert(newArticles)

  if (error) {
    console.error('Error storing new articles in Supabase:', error)
    throw error
  }

  console.log(`Stored ${newArticles.length} new articles in Supabase.`)
  return newArticles.length
}
