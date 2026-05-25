'use client'

import React from 'react'

const CATEGORIES = [
  { id: 'all', label: 'All Stories', icon: '🌍' },
  { id: 'india', label: 'India', icon: '🇮🇳' },
  { id: 'business', label: 'Business', icon: '💼' },
  { id: 'stocks', label: 'Stocks', icon: '📈' },
  { id: 'technology', label: 'Technology', icon: '💻' },
  { id: 'world', label: 'World', icon: '🌐' },
  { id: 'sports', label: 'Sports', icon: '🏏' },
]

interface CategoryTabsProps {
  activeCategory: string
  onChange: (id: string) => void
}

export default function CategoryTabs({ activeCategory, onChange }: CategoryTabsProps) {
  return (
    <div className="w-full flex items-center overflow-x-auto no-scrollbar gap-2 mb-6 pb-1">
      {CATEGORIES.map((cat) => {
        const active = activeCategory === cat.id
        return (
          <button
            key={cat.id}
            type="button"
            onClick={() => onChange(cat.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-300 whitespace-nowrap active:scale-95 shrink-0 ${
              active
                ? 'gradient-brand text-white shadow-lg shadow-brand-500/15'
                : 'bg-surface-container-lowest dark:bg-surface-container border border-slate-200/50 dark:border-slate-700/40 text-slate-600 dark:text-slate-400 hover:border-brand-400/30 dark:hover:border-brand-400/20 hover:text-brand-600 dark:hover:text-brand-400'
            }`}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        )
      })}
    </div>
  )
}
