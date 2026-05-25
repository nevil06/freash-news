import type { Metadata, Viewport } from 'next'
import { Inter, JetBrains_Mono } from 'next/font/google'
import './globals.css'
import Navbar from '@/components/layout/Navbar'
import MobileNav from '@/components/layout/MobileNav'
import CookieConsent from '@/components/common/CookieConsent'
import ChatPanel from '@/components/chat/ChatPanel'
import { ToastProvider } from '@/components/ui/Toast'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const jetbrains = JetBrains_Mono({ 
  subsets: ['latin'], 
  variable: '--font-jetbrains',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'Taza Khabar — AI-Powered News Intelligence for India',
  description: 'Get verified, multilingual 60-word news summaries from 50+ Indian and global sources. Powered by AI. Available in Hindi, Tamil, Telugu, Kannada, Bengali, Malayalam, Gujarati, Marathi.',
  manifest: '/manifest.json',
  keywords: ['Indian news', 'AI news summary', 'multilingual news', 'stock market India', 'Hindi news', 'Taza Khabar'],
  authors: [{ name: 'Taza Khabar Team' }],
}

export const viewport: Viewport = {
  themeColor: '#0A0A0F',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`dark ${inter.variable} ${jetbrains.variable}`}>
      <body className="font-sans bg-background text-foreground min-h-screen antialiased flex flex-col selection:bg-saffron-500/20 selection:text-saffron-500">
        
        <ToastProvider>
          {/* Navigation header */}
          <Navbar />

          {/* Main Content Area */}
          <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
            {children}
          </main>

          {/* Footer */}
          <footer className="hidden md:block py-10 border-t border-ink-700/30 bg-ink-950 text-center mt-12">
            <div className="max-w-7xl mx-auto px-4 space-y-2">
              <p className="text-xs font-bold text-text-muted tracking-wide">
                © {new Date().getFullYear()} Taza Khabar. All rights reserved.
              </p>
              <p className="text-[10px] text-ink-500 font-semibold tracking-wider uppercase">
                Made for India with ❤️ · Powered by AI
              </p>
            </div>
          </footer>

          {/* Mobile bottom nav menu */}
          <MobileNav />

          {/* AI Stock Chatbot (floating, authenticated only) */}
          <ChatPanel />

          {/* GDPR & DPDP Cookie Consent Banner */}
          <CookieConsent />
        </ToastProvider>

      </body>
    </html>
  )
}
