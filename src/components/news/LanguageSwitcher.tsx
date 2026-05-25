'use client'

import { useState, useRef, useEffect } from 'react'
import { Languages, X } from 'lucide-react'
import clsx from 'clsx'

const LANGUAGES = [
  { code: 'english', label: 'English', native: 'EN', flag: '🇬🇧' },
  { code: 'hindi', label: 'Hindi', native: 'हिन्दी', flag: '🇮🇳' },
  { code: 'kannada', label: 'Kannada', native: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'tamil', label: 'Tamil', native: 'தமிழ்', flag: '🇮🇳' },
  { code: 'telugu', label: 'Telugu', native: 'తెలుగు', flag: '🇮🇳' },
  { code: 'malayalam', label: 'Malayalam', native: 'മലയാളം', flag: '🇮🇳' },
  { code: 'bengali', label: 'Bengali', native: 'বাংলা', flag: '🇮🇳' },
  { code: 'gujarati', label: 'Gujarati', native: 'ગુજરાતી', flag: '🇮🇳' },
  { code: 'marathi', label: 'Marathi', native: 'मराठी', flag: '🇮🇳' },
] as const

interface LanguageSwitcherProps {
  currentLanguage: string
  onLanguageChange: (language: string) => void
}

export default function LanguageSwitcher({ currentLanguage, onLanguageChange }: LanguageSwitcherProps) {
  const [isOpen, setIsOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  // Close on Escape
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [])

  const currentLang = LANGUAGES.find(l => l.code === currentLanguage) || LANGUAGES[0]

  return (
    <div ref={panelRef} className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-[9990]">
      {/* Language selection panel */}
      {isOpen && (
        <div className="absolute bottom-14 right-0 mb-2 glass border border-ink-700/50 rounded-2xl p-3 shadow-tonal-xl animate-fade-up min-w-[200px]">
          <div className="flex items-center justify-between mb-2 px-1">
            <h4 className="text-[10px] font-black uppercase tracking-wider text-text-muted">
              Select Language
            </h4>
            <button 
              onClick={() => setIsOpen(false)}
              className="text-text-muted hover:text-text-primary transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => {
                  onLanguageChange(lang.code)
                  setIsOpen(false)
                }}
                className={clsx(
                  'flex items-center gap-2.5 w-full px-3 py-2 rounded-xl text-left transition-all duration-200',
                  currentLanguage === lang.code
                    ? 'bg-saffron-500/15 text-saffron-400 border border-saffron-500/20'
                    : 'hover:bg-ink-800/80 text-text-secondary hover:text-text-primary border border-transparent'
                )}
              >
                <span className="text-sm">{lang.flag}</span>
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-bold block">{lang.label}</span>
                  <span className="text-[9px] text-text-muted font-medium">{lang.native}</span>
                </div>
                {currentLanguage === lang.code && (
                  <div className="w-1.5 h-1.5 rounded-full bg-saffron-500 shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Floating trigger button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={clsx(
          'w-12 h-12 rounded-full flex items-center justify-center',
          'shadow-tonal-xl transition-all duration-300 active:scale-95',
          isOpen
            ? 'bg-saffron-500 text-white shadow-glow-saffron'
            : 'glass border border-ink-700/50 text-text-secondary hover:text-saffron-400 hover:border-saffron-500/30'
        )}
        aria-label="Switch language"
      >
        <Languages className="w-5 h-5" />
      </button>
    </div>
  )
}
