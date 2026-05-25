import { Resend } from 'resend'

const resendApiKey = process.env.RESEND_API_KEY
const resend = resendApiKey ? new Resend(resendApiKey) : null

export async function sendEmailDigest(
  email: string,
  userName: string,
  stories: any[]
) {
  const html = generateEmailHTML(userName, stories)

  if (!resend) {
    console.warn('RESEND_API_KEY not defined. Logging HTML email digest output to console.')
    console.log(`[MOCK EMAIL SEND TO ${email}]:\nuserName: ${userName}\nstories count: ${stories.length}`)
    return { id: 'mock-email-id-' + Math.random().toString(36).substr(2, 9) }
  }

  try {
    const data = await resend.emails.send({
      from: 'Fresh News <digest@yourdomain.com>',
      to: email,
      subject: `🗞️ Your Daily News Digest — ${new Date().toLocaleDateString('en-IN')}`,
      html,
    })

    if (data.error) {
      console.error(`Resend API error sending email to ${email}:`, data.error)
      throw new Error(data.error.message)
    }

    console.log(`Email digest successfully sent to ${email}`)
    return data
  } catch (error) {
    console.error(`Email send failed for ${email}:`, error)
    throw error
  }
}

function generateEmailHTML(userName: string, stories: any[]): string {
  const storiesHTML = stories.map((story, i) => `
    <tr>
      <td style="padding: 16px 0; border-bottom: 1px solid #e2e8f0;">
        <span style="display: inline-block; background-color: #6366f1; color: white; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em;">
          ${story.tags?.[0] || 'news'}
        </span>
        <h3 style="margin: 8px 0 4px; font-size: 16px; color: #1e293b; font-weight: 700;">
          ${story.headline}
        </h3>
        <p style="margin: 0 0 6px 0; font-size: 14px; color: #475569; line-height: 1.5;">
          ${story.summary}
        </p>
        ${story.why_it_matters ? `
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #4f46e5; font-style: italic;">
          <strong>Why it matters:</strong> ${story.why_it_matters}
        </p>` : ''}
      </td>
    </tr>
  `).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Fresh News Digest</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f8fafc; color: #1e293b;">
      <div style="background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);">
        
        <div style="text-align: center; padding-bottom: 24px; border-bottom: 2px solid #6366f1;">
          <h1 style="color: #6366f1; font-size: 28px; margin: 0; font-weight: 800;">🗞️ Fresh News</h1>
          <p style="color: #64748b; margin: 4px 0 0 0; font-size: 12px; font-weight: 600; letter-spacing: 0.1em; text-transform: uppercase;">Your Daily News Intelligence</p>
        </div>
        
        <p style="font-size: 15px; color: #334155; line-height: 1.6; margin: 24px 0;">
          Good morning, <strong>${userName}</strong>! Here is your curated Indian news intelligence digest for today, selected based on your interests:
        </p>
        
        <table style="width: 100%; border-collapse: collapse;">
          ${storiesHTML}
        </table>
        
        <div style="text-align: center; padding: 32px 0 16px 0;">
          <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" 
             style="display: inline-block; background: linear-gradient(to right, #6366f1, #a855f7); color: white; padding: 12px 28px; border-radius: 12px; text-decoration: none; font-weight: 750; font-size: 14px; box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.2);">
            Read Full Stories on Dashboard →
          </a>
        </div>
        
        <div style="border-t: 1px solid #e2e8f0; padding-top: 24px; text-align: center; margin-top: 16px;">
          <p style="font-size: 11px; color: #94a3b8; line-height: 1.5; margin: 0;">
            You are receiving this daily newsletter because you opted in on your Fresh News account.<br/>
            To change notification settings or opt out, visit your <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/settings" style="color: #6366f1; font-weight: bold; text-decoration: underline;">Settings page</a>.
          </p>
        </div>

      </div>
    </body>
    </html>
  `
}
