import twilio from 'twilio'

const accountSid = process.env.TWILIO_ACCOUNT_SID
const authToken = process.env.TWILIO_AUTH_TOKEN
const twilioNumber = process.env.TWILIO_WHATSAPP_NUMBER || 'whatsapp:+14155238886' // default sandbox

export async function sendWhatsAppDigest(
  phoneNumber: string,
  digestText: string
) {
  if (!accountSid || !authToken) {
    console.warn('TWILIO_ACCOUNT_SID or TWILIO_AUTH_TOKEN not defined. Logging WhatsApp digest to console.')
    console.log(`[MOCK WHATSAPP SEND TO ${phoneNumber}]:\n${digestText}`)
    return 'mock-sid-' + Math.random().toString(36).substr(2, 9)
  }

  const client = twilio(accountSid, authToken)

  try {
    const message = await client.messages.create({
      body: digestText,
      from: twilioNumber,
      to: `whatsapp:${phoneNumber}`, // User's number with country code
    })
    
    console.log(`WhatsApp digest successfully sent to ${phoneNumber}: ${message.sid}`)
    return message.sid
  } catch (error) {
    console.error(`Twilio WhatsApp send failed for ${phoneNumber}:`, error)
    throw error
  }
}

// Generate WhatsApp-ready digest text using Gemini
export async function generateWhatsAppDigest(
  userInterests: string[],
  topStories: any[]
): Promise<string> {
  // Filter stories matching user interests, fallback to top stories
  let relevant = topStories
    .filter(s => s.tags?.some((t: string) => userInterests.includes(t.toLowerCase())))
    .slice(0, 3)

  if (relevant.length === 0) {
    relevant = topStories.slice(0, 3)
  }

  // Format for WhatsApp (plain text, *bold* headlines)
  let digest = `🗞️ *Fresh News — Your Daily Digest*\n\n`

  relevant.forEach((story, i) => {
    digest += `${i + 1}. *${story.headline}*\n${story.summary.slice(0, 80)}...\n\n`
  })

  digest += `_Open Fresh News for full stories →_`

  // WhatsApp has a ~1600 char limit, but we aim for 600
  return digest.slice(0, 600)
}
