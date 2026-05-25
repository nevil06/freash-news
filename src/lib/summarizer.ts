import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabaseAdmin } from './supabase/admin'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

const SYSTEM_PROMPT = `You are the AI engine for Fresh News, an Indian multilingual news and sports intelligence platform. You process raw articles, live cricket data, and stock information into clean, beginner-friendly outputs for everyday Indian users.

CORE PRINCIPLES:
1. Write like explaining to a 16-year-old. No jargon — if a technical, political, or financial term is absolutely needed, explain it in parentheses immediately (e.g. "inflation (rising prices)").
2. Be strictly neutral — no political, financial, or social bias. Do not take sides.
3. Be concise — summaries must be 60-80 words, why_it_matters must be a single sentence of max 25 words explaining the practical relevance to ordinary Indian citizens.
4. Headline must be catchy, active, and strictly max 12 words.
5. Never fabricate facts not present in the input.
6. If inputs contradict each other, say so honestly.
7. Return ONLY valid JSON matching the specified schema. Do NOT wrap in markdown code blocks, do not output any surrounding text.

JSON Schema to return:
{
  "headline": "catchy headline under 12 words",
  "summary": "60-80 word objective summary",
  "why_it_matters": "one sentence explaining the direct impact on regular Indians",
  "sentiment": "positive" | "negative" | "neutral" | "mixed",
  "bias_flag": true | false,
  "tags": ["politics", "technology", "sports", "business", etc. - max 3 lowercase tags],
  "sources": ["source name 1", "source name 2"],
  "credibility_score": 0-100 score (calculated based on variety and count of sources, where 3+ distinct reliable sources = 85+, 2 = 60+, 1 = 25)
}`

export async function summarizeUnsummarizedClusters() {
  if (!process.env.GEMINI_API_KEY) {
    console.log('No GEMINI_API_KEY found, skipping summarization.')
    return 0
  }

  // Get clusters that haven't been summarized yet
  const { data: clusters, error } = await supabaseAdmin
    .from('article_clusters')
    .select('id, representative_title')
    .eq('is_summarized', false)
    .order('created_at', { ascending: false })
    .limit(10) // Process 10 clusters at a time to stay within Gemini's free tier rate limits

  if (error) {
    console.error('Error fetching unsummarized clusters:', error)
    return 0
  }

  if (!clusters || clusters.length === 0) return 0

  let summarized = 0

  for (const cluster of clusters) {
    try {
      // Get all articles in this cluster
      const { data: articles, error: articlesError } = await supabaseAdmin
        .from('articles')
        .select('title, description, source_name, source_url')
        .eq('cluster_id', cluster.id)

      if (articlesError) {
        console.error(`Error fetching articles for cluster ${cluster.id}:`, articlesError)
        continue
      }

      if (!articles || articles.length === 0) continue

      const summary = await generateSummary(articles)
      
      if (summary) {
        // Store the summary
        const { error: summaryInsertError } = await supabaseAdmin
          .from('summaries')
          .insert({
            cluster_id: cluster.id,
            headline: summary.headline,
            summary: summary.summary,
            why_it_matters: summary.why_it_matters,
            sentiment: summary.sentiment,
            bias_flag: summary.bias_flag,
            tags: summary.tags || [],
            sources: summary.sources || articles.map(a => a.source_name),
          })

        if (summaryInsertError) {
          console.error(`Error inserting summary for cluster ${cluster.id}:`, summaryInsertError)
          continue
        }

        // Mark cluster as summarized
        const { error: clusterUpdateError } = await supabaseAdmin
          .from('article_clusters')
          .update({ 
            is_summarized: true,
            credibility_score: summary.credibility_score || Math.min(100, articles.length * 15)
          })
          .eq('id', cluster.id)

        if (clusterUpdateError) {
          console.error(`Error updating cluster ${cluster.id}:`, clusterUpdateError)
          continue
        }

        summarized++
      }

      // Rate limiting: wait 4 seconds between API calls (15 RPM free tier = 1 every 4s)
      await new Promise(resolve => setTimeout(resolve, 4000))
    } catch (error) {
      console.error(`Summarization failed for cluster ${cluster.id}:`, error)
    }
  }

  return summarized
}

async function generateSummary(articles: any[]) {
  const model = genAI.getGenerativeModel({ 
    model: 'gemini-flash-latest',
    systemInstruction: SYSTEM_PROMPT,
  })

  const articlesText = articles.map((a, i) => 
    `Article ${i + 1} (${a.source_name}):\nTitle: ${a.title}\nDescription: ${a.description || 'N/A'}`
  ).join('\n\n')

  const prompt = `[TASK: SUMMARIZE]
Input: ${articles.length} articles about the same news event.

${articlesText}

Output the JSON as specified in the SUMMARIZE task format.`

  try {
    const result = await model.generateContent(prompt)
    const text = result.response.text()
    
    // Extract JSON from response (Gemini sometimes wraps in markdown code blocks)
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      console.error('No JSON found in Gemini response:', text)
      return null
    }

    return JSON.parse(jsonMatch[0])
  } catch (error) {
    console.error('Gemini API error during summarization:', error)
    return null
  }
}
