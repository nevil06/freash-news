import { NextRequest, NextResponse } from 'next/server'
import { translateSummary } from '@/lib/translator'

export async function POST(request: NextRequest) {
  try {
    const { summaryId, language } = await request.json()

    if (!summaryId || !language) {
      return NextResponse.json({ error: 'Missing summaryId or language parameters' }, { status: 400 })
    }

    const translation = await translateSummary(summaryId, language)
    return NextResponse.json(translation)
  } catch (error: any) {
    console.error('Translation route error:', error)
    return NextResponse.json({ error: 'Translation failed', details: error.message }, { status: 500 })
  }
}
