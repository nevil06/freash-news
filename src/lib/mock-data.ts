export interface MockSummary {
  id: string
  cluster_id: string
  headline: string
  summary: string
  why_it_matters: string
  sentiment: 'positive' | 'negative' | 'neutral' | 'mixed'
  bias_flag: boolean
  tags: string[]
  sources: string[]
  created_at: string
  article_clusters: {
    id: string
    representative_title: string
    article_count: number
    credibility_score: number
    category: string
    created_at: string
  }
}

export const MOCK_SUMMARIES: MockSummary[] = [
  {
    id: 'mock-article-1',
    cluster_id: 'mock-cluster-1',
    headline: 'ISRO Starts Year With Launch Of Polar Astronomy Satellite',
    summary: 'The Indian Space Research Organisation (ISRO) successfully launched its polarimetry satellite, XPoSat, aboard the PSLV-C58 rocket from Sriharikota. The mission aims to study intense cosmic X-ray sources like black holes and neutron stars, making India only the second country globally to have a dedicated polarimetry observatory after the United States.',
    why_it_matters: 'This establishes India as a global space science powerhouse, paving the way for deep space astronomical research.',
    sentiment: 'positive',
    bias_flag: false,
    tags: ['technology', 'science', 'india'],
    sources: ['ISRO', 'Times of India', 'NDTV'],
    created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
    article_clusters: {
      id: 'mock-cluster-1',
      representative_title: 'ISRO Launches PSLV-C58 Carrying XPoSat Satellite Successfully',
      article_count: 3,
      credibility_score: 92,
      category: 'technology',
      created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    }
  },
  {
    id: 'mock-article-2',
    cluster_id: 'mock-cluster-2',
    headline: 'Reliance Jio Deploys 5G Across 400 Cities Marking Massive Expansion',
    summary: 'Reliance Jio Infocomm has officially completed its nationwide 5G rollout phase, deploying standalone 5G networks across 400 cities and towns in India. The network supports gigabit speeds and aims to connect millions of small businesses, rural clinics, and university campuses with high-speed internet.',
    why_it_matters: 'This will boost digital services, distance education, and tele-health setups for millions of everyday Indians.',
    sentiment: 'positive',
    bias_flag: false,
    tags: ['technology', 'business', 'startups'],
    sources: ['Economic Times', 'Livemint', 'Financial Express'],
    created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
    article_clusters: {
      id: 'mock-cluster-2',
      representative_title: 'Reliance Jio Rolls Out Nationwide 5G Network Across 400 Indian Cities',
      article_count: 3,
      credibility_score: 88,
      category: 'technology',
      created_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
    }
  },
  {
    id: 'mock-article-3',
    cluster_id: 'mock-cluster-3',
    headline: 'RBI Directs Nationwide Rollout of Cardless UPI Cash Withdrawals',
    summary: 'The Reserve Bank of India (RBI) has issued a directive instructing commercial banks and ATM networks to implement Cardless Cash Withdrawal (ICCW) facilities using Unified Payments Interface (UPI). Customers can now withdraw cash from participating ATMs simply by scanning a secure dynamic QR code on screen.',
    why_it_matters: 'This makes banking much safer by eliminating ATM card skimming and fraud for common citizens.',
    sentiment: 'neutral',
    bias_flag: false,
    tags: ['business', 'stocks', 'india'],
    sources: ['RBI', 'Moneycontrol', 'Indian Express'],
    created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
    article_clusters: {
      id: 'mock-cluster-3',
      representative_title: 'RBI Directs Banks to Enable Easy UPI Cash Withdrawals Nationwide',
      article_count: 3,
      credibility_score: 95,
      category: 'business',
      created_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    }
  },
  {
    id: 'mock-article-4',
    cluster_id: 'mock-cluster-4',
    headline: 'BCCI Names Core Squad For T20 World Cup Under Rohit Sharma',
    summary: "The Board of Control for Cricket in India (BCCI) has finalized its 15-member national squad for the upcoming ICC Men's T20 World Cup, selecting veteran opener Rohit Sharma as captain. The selection panel prioritized versatile all-rounders, bringing back key spin-bowlers, and giving opportunities to emerging IPL performers.",
    why_it_matters: "This builds a highly competitive team for India's quest to bring home the ICC T20 trophy.",
    sentiment: 'positive',
    bias_flag: false,
    tags: ['sports', 'india'],
    sources: ['ESPNcricinfo', 'NDTV Sports', 'BCCI'],
    created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8 hours ago
    article_clusters: {
      id: 'mock-cluster-4',
      representative_title: 'BCCI Announces India Squad For Upcoming T20 World Cup Matches',
      article_count: 3,
      credibility_score: 85,
      category: 'sports',
      created_at: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
    }
  },
  {
    id: 'mock-article-5',
    cluster_id: 'mock-cluster-5',
    headline: 'Sensex Jumps 800 Points to Historic Highs as IT Shares Rally',
    summary: 'The BSE Sensex benchmark index jumped over 800 points, scaling a historic high of 74,500 during active trading sessions. The rally was spearheaded by index heavyweights in the IT, banking, and pharmaceutical sectors, triggered by positive macroeconomic indicators and robust corporate earnings announcements.',
    why_it_matters: "This shows strong foreign investor confidence in India's long-term economic growth indicators.",
    sentiment: 'positive',
    bias_flag: false,
    tags: ['stocks', 'business'],
    sources: ['Moneycontrol', 'BSE India', 'Economic Times'],
    created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(), // 12 hours ago
    article_clusters: {
      id: 'mock-cluster-5',
      representative_title: 'Sensex Surges 800 Points Reaching All-Time High Over Sector Stocks',
      article_count: 3,
      credibility_score: 90,
      category: 'stocks',
      created_at: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
    }
  },
  {
    id: 'mock-article-6',
    cluster_id: 'mock-cluster-6',
    headline: 'Central Government Expands Direct Cash Transfers For Indian Farmers',
    summary: 'The Central Government of India has approved an expansion of the PM-KISAN Direct Benefit Transfer (DBT) system. The new framework increases direct cash transfers to small and marginal farmers, routing funds directly to verified Jan Dhan bank accounts to bypass intermediate brokers and administrative leaks.',
    why_it_matters: 'This puts money directly into the pockets of rural families, providing crucial support for seeds and fertilizers.',
    sentiment: 'positive',
    bias_flag: false,
    tags: ['india', 'politics', 'business'],
    sources: ['The Hindu', 'Times of India', 'NDTV'],
    created_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(), // 18 hours ago
    article_clusters: {
      id: 'mock-cluster-6',
      representative_title: 'Government Expands Direct Benefit Transfer System For Small Farmers',
      article_count: 3,
      credibility_score: 91,
      category: 'india',
      created_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
    }
  }
]

export const MOCK_SOURCES = [
  {
    id: 'mock-src-1',
    source_name: 'Times of India',
    source_url: 'https://timesofindia.indiatimes.com',
    title: 'ISRO Polar Astronomy Observatory Launch Achieved Successfully',
    published_at: new Date(Date.now() - 2.5 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'mock-src-2',
    source_name: 'NDTV Space',
    source_url: 'https://www.ndtv.com',
    title: 'Historic Day: ISRO Launches PSLV-C58 XPoSat Mission',
    published_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()
  }
]
