import { GoogleGenerativeAI } from '@google/generative-ai'
import { supabaseAdmin } from './supabase/admin'
import { MOCK_SUMMARIES } from './mock-data'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

export const SUPPORTED_LANGUAGES = [
  'hindi', 'kannada', 'tamil', 'telugu', 
  'malayalam', 'bengali', 'gujarati', 'marathi'
] as const

export type SupportedLanguage = typeof SUPPORTED_LANGUAGES[number]

const TRANSLATE_SYSTEM_PROMPT = `You are the AI translation engine for Fresh News. 
Translate the given English news headline, summary, and why_it_matters into the requested target Indian language.

CORE TRANSLATION RULES:
1. Translate contextually, not literally. Ensure the tone is professional, natural, and highly readable in the target language.
2. Keep player names, country names, place names, acronyms (like ISRO, BCCI, NASA), and numbers exactly as-is in their original script OR transliterated standard form in the target script (whichever is more natural for native speakers).
3. Do NOT translate technical terms that are commonly used in English in India (like "mobile phone", "internet", "cricket match", "stocks"). Transliterate them in the target script instead.
4. Output strictly a single JSON block. Do not add markdown backticks, explanations or other surrounding text.

JSON Schema to return:
{
  "language": "target language name",
  "headline": "translated headline",
  "summary": "translated 60-80 word summary",
  "why_it_matters": "translated why_it_matters sentence"
}`

// On-demand translation: translate when a user requests a specific language
export async function translateSummary(
  summaryId: string, 
  targetLanguage: string
): Promise<any> {
  if (!SUPPORTED_LANGUAGES.includes(targetLanguage as any)) {
    throw new Error(`Unsupported target language: ${targetLanguage}`)
  }

  // Bypassing DB for mock summaries
  if (summaryId.startsWith('mock-')) {
    const mockSummary = MOCK_SUMMARIES.find((s) => s.id === summaryId)
    if (!mockSummary) {
      throw new Error(`Mock summary not found: ${summaryId}`)
    }

    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY environment variable is not defined.')
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-flash-latest',
      systemInstruction: TRANSLATE_SYSTEM_PROMPT,
    })

    const prompt = `[TASK: TRANSLATE]
Target language: ${targetLanguage}

Headline: ${mockSummary.headline}
Summary: ${mockSummary.summary}
Why it matters: ${mockSummary.why_it_matters}`

    const result = await model.generateContent(prompt)
    const text = result.response.text()
    
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) {
      throw new Error('Translation returned invalid JSON format')
    }
    
    const translated = JSON.parse(jsonMatch[0])

    return {
      summary_id: summaryId,
      language: targetLanguage,
      headline: translated.headline,
      summary: translated.summary,
      why_it_matters: translated.why_it_matters,
    }
  }

  // Check if translation already exists (cache hit)
  const { data: existing, error: existingError } = await supabaseAdmin
    .from('translations')
    .select('*')
    .eq('summary_id', summaryId)
    .eq('language', targetLanguage)
    .maybeSingle()

  if (existing) {
    console.log(`Translation cache hit for summary ${summaryId} in ${targetLanguage}.`)
    return existing
  }

  // Get the English summary
  const { data: summary, error: summaryError } = await supabaseAdmin
    .from('summaries')
    .select('headline, summary, why_it_matters')
    .eq('id', summaryId)
    .single()

  if (summaryError || !summary) {
    throw new Error(`English summary not found or error occurred: ${summaryError?.message}`)
  }

  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY environment variable is not defined.')
  }

  // Call Gemini for translation
  const model = genAI.getGenerativeModel({
    model: 'gemini-flash-latest',
    systemInstruction: TRANSLATE_SYSTEM_PROMPT,
  })

  const prompt = `[TASK: TRANSLATE]
Target language: ${targetLanguage}

Headline: ${summary.headline}
Summary: ${summary.summary}
Why it matters: ${summary.why_it_matters}`

  const result = await model.generateContent(prompt)
  const text = result.response.text()
  
  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) {
    throw new Error('Translation returned invalid JSON format')
  }
  
  const translated = JSON.parse(jsonMatch[0])

  // Store in database translations table for future caching
  const { data: stored, error: insertError } = await supabaseAdmin
    .from('translations')
    .insert({
      summary_id: summaryId,
      language: targetLanguage,
      headline: translated.headline,
      summary: translated.summary,
      why_it_matters: translated.why_it_matters,
    })
    .select()
    .single()

  if (insertError) {
    console.error('Error caching translation in Supabase:', insertError)
    // Return the translated object directly if caching fails to not block the user experience
    return {
      summary_id: summaryId,
      language: targetLanguage,
      headline: translated.headline,
      summary: translated.summary,
      why_it_matters: translated.why_it_matters,
    }
  }

  return stored
}
