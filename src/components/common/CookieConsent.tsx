'use client'

import { useState, useEffect } from 'react'
import Button from '../ui/Button'
import { ShieldAlert } from 'lucide-react'

export default function CookieConsent() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const consent = localStorage.getItem('analytics_consent')
    if (!consent) {
      // Show banner after 2 seconds
      const timer = setTimeout(() => setVisible(true), 2000)
      return () => clearTimeout(timer)
    }
  }, [])

  const handleAccept = () => {
    localStorage.setItem('analytics_consent', 'accepted')
    setVisible(false)
  }

  const handleDecline = () => {
    localStorage.setItem('analytics_consent', 'declined')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-md bg-slate-900/95 dark:bg-slate-950/95 backdrop-blur-md text-white p-6 rounded-2xl border border-slate-800 shadow-2xl z-50 flex flex-col gap-4 animate-fade-up">
      
      {/* Title */}
      <div className="flex gap-2.5">
        <ShieldAlert className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <h4 className="text-xs font-black uppercase tracking-wider text-brand-400">Privacy & Consent</h4>
          <p className="text-xs text-slate-300 leading-relaxed font-semibold">
            We use anonymized cookies to personalize your feed, analyze reading habits, and verify content.
          </p>
        </div>
      </div>

      {/* Buttons */}
      <div className="flex justify-end gap-2.5 pt-1">
        <button
          onClick={handleDecline}
          className="px-4 py-2 border border-slate-700 hover:bg-slate-800 rounded-xl text-xs font-bold text-slate-400 hover:text-white transition-all"
        >
          Decline
        </button>
        <button
          onClick={handleAccept}
          className="px-4 py-2 gradient-brand text-white rounded-xl text-xs font-black shadow-lg shadow-brand-500/20 active:scale-95 transition-all"
        >
          Accept
        </button>
      </div>

    </div>
  )
}
