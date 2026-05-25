import Link from 'next/link'
import { ShieldCheck, Lock, Eye, Trash2, ArrowLeft } from 'lucide-react'

export const dynamic = 'force-static'

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8 pb-20">
      
      {/* Back to Home */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-slate-500 hover:text-saffron-500 text-xs font-semibold transition-colors duration-300"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Taza Khabar</span>
      </Link>

      {/* Header */}
      <div className="space-y-3 border-b border-ink-700/30 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight font-display bg-gradient-to-r from-saffron-500 to-saffron-300 bg-clip-text text-transparent">
          Privacy Policy
        </h1>
        <p className="text-sm font-semibold text-text-secondary">
          Last Updated: May 25, 2026. In compliance with the DPDP Act, 2023 (India).
        </p>
      </div>

      {/* Content Sections */}
      <div className="space-y-6 text-sm text-text-secondary leading-relaxed font-medium">
        <p>
          Welcome to <strong>Taza Khabar</strong>. We value your privacy and are committed to protecting your personal data in accordance with the Digital Personal Data Protection (DPDP) Act, 2023 (India). This policy explains how we collect, process, and protect your information when you use our news and market intelligence platform.
        </p>

        {/* DPDP Core Principles Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4">
          <div className="p-4 rounded-xl border border-ink-700/30 bg-ink-950/40 space-y-2">
            <Eye className="w-4.5 h-4.5 text-saffron-500" />
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Consent Gated</h4>
            <p className="text-[10px] text-text-muted leading-relaxed">
              We process data only with your explicit consent. You can opt out or change preferences at any time.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-ink-700/30 bg-ink-950/40 space-y-2">
            <Lock className="w-4.5 h-4.5 text-saffron-500" />
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Safe Processing</h4>
            <p className="text-[10px] text-text-muted leading-relaxed">
              Your data is encrypted in transit and at rest. We do not sell your personal reading habits to third parties.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-ink-700/30 bg-ink-950/40 space-y-2">
            <Trash2 className="w-4.5 h-4.5 text-saffron-500" />
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Right to Erasure</h4>
            <p className="text-[10px] text-text-muted leading-relaxed">
              Under the DPDP Act, you have the right to request deletion of all account data and interaction history.
            </p>
          </div>
        </div>

        {/* Section 1 */}
        <div className="space-y-2.5">
          <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="w-1.5 h-4 bg-saffron-500 rounded-full" />
            1. Information We Collect
          </h3>
          <p>
            To provide personalized Indian-centric news summaries and stock market tracking, we collect:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Account Data:</strong> Name, email address, phone number (collected during signup and onboarding).</li>
            <li><strong>Preferences:</strong> Your selected regional language and categories of interest.</li>
            <li><strong>Implicit Interactions:</strong> Page views, article read duration, bookmark saves, and share triggers (used by the recommendation engine).</li>
            <li><strong>Market Tools Data:</strong> Tickers you add to your watchlist, custom stock price alerts you set, and chat transcripts with our stock AI assistant.</li>
          </ul>
        </div>

        {/* Section 2 */}
        <div className="space-y-2.5">
          <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="w-1.5 h-4 bg-saffron-500 rounded-full" />
            2. How We Use Your Data
          </h3>
          <p>
            Your personal data is strictly processed to:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Generate personalized content feeds (content-based and collaborative filtering).</li>
            <li>Enforce SEBI-compliant daily chatbot search limits based on your subscription tier.</li>
            <li>Trigger push notifications, WhatsApp alerts, or email digests based on your explicit preferences.</li>
            <li>Improve AI summarization accuracy and detect local news contradictions.</li>
          </ul>
        </div>

        {/* Section 3 */}
        <div className="space-y-2.5">
          <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="w-1.5 h-4 bg-saffron-500 rounded-full" />
            3. Data Deletion and Your Rights
          </h3>
          <p>
            In compliance with DPDP regulations:
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong>Withdrawal of Consent:</strong> You can turn off interaction tracking or unsubscribe from automated digests in your settings panel.</li>
            <li><strong>Data Portability:</strong> You may request a copy of your chat history and profile logs by contacting support.</li>
            <li><strong>Account Deletion:</strong> Clicking "Delete Account" in your profile dashboard will permanently purge all information from our active databases, including watchlist items, alert configs, chat history, and pgvector interaction records.</li>
          </ul>
        </div>

        {/* Section 4 */}
        <div className="space-y-2.5">
          <h3 className="text-base font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <span className="w-1.5 h-4 bg-saffron-500 rounded-full" />
            4. SEBI Compliance Disclaimer
          </h3>
          <p className="italic text-text-muted">
            Note: Our Stock AI assistant, TazaBot, is grounded in factual public stock quotes and recent news. We do not provide financial, buy, sell, or hold advice. All chatbot responses should be used for informational purposes only. Please consult a SEBI-registered financial advisor before making any investment decisions.
          </p>
        </div>

        {/* Contact Info */}
        <div className="p-4 rounded-2xl bg-ink-950 border border-ink-700/30 text-center space-y-1">
          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">Grievance Officer</h4>
          <p className="text-xs text-text-muted">
            For questions regarding privacy, consent withdrawal, or DPDP compliance, reach out to: <span className="text-saffron-400">privacy@tazakhabar.in</span>
          </p>
        </div>
      </div>
    </div>
  )
}
