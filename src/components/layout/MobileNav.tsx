'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Newspaper, TrendingUp, Bell, Settings } from 'lucide-react'

export default function MobileNav() {
  const pathname = usePathname()

  const tabs = [
    { href: '/', label: 'News', icon: Newspaper },
    { href: '/stocks', label: 'Stocks', icon: TrendingUp },
    { href: '/digest', label: 'Digest', icon: Bell },
    { href: '/settings', label: 'Settings', icon: Settings },
  ]

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 h-16 glass-heavy border-t border-slate-200/30 dark:border-slate-700/30 md:hidden flex items-center justify-around px-2">
      {tabs.map((tab) => {
        const Icon = tab.icon
        const active = pathname === tab.href || (tab.href !== '/' && pathname.startsWith(tab.href))
        
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`flex flex-col items-center justify-center w-16 h-full gap-1 transition-all duration-300 relative ${
              active
                ? 'text-brand-500 dark:text-brand-400'
                : 'text-slate-400 dark:text-slate-500 hover:text-brand-500 dark:hover:text-brand-400'
            }`}
          >
            <div className={`p-1.5 rounded-xl transition-all duration-300 ${
              active ? 'bg-brand-500/10 dark:bg-brand-500/15' : ''
            }`}>
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-bold tracking-wide">{tab.label}</span>
            {active && (
              <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full gradient-brand" />
            )}
          </Link>
        )
      })}
    </nav>
  )
}
