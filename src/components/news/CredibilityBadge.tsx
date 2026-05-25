'use client'

import { useState } from 'react'
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react'
import clsx from 'clsx'

interface CredibilityBadgeProps {
  score: number
  showTooltip?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export default function CredibilityBadge({ 
  score, 
  showTooltip = true, 
  size = 'sm',
  className 
}: CredibilityBadgeProps) {
  const [tooltipOpen, setTooltipOpen] = useState(false)

  const tier = score >= 80 ? 'verified' : score >= 50 ? 'partial' : 'unverified'

  const config = {
    verified: {
      Icon: ShieldCheck,
      label: 'Verified',
      tooltip: `Credibility: ${score}/100 — Confirmed by 3+ reliable sources`,
      colors: 'text-verified bg-verified/10 border-verified/20',
      dot: 'bg-verified',
    },
    partial: {
      Icon: ShieldAlert,
      label: 'Partial',
      tooltip: `Credibility: ${score}/100 — Reported by 1-2 sources, needs more confirmation`,
      colors: 'text-unverified bg-unverified/10 border-unverified/20',
      dot: 'bg-unverified',
    },
    unverified: {
      Icon: ShieldX,
      label: 'Unverified',
      tooltip: `Credibility: ${score}/100 — Single source or unconfirmed report`,
      colors: 'text-alert bg-alert/10 border-alert/20',
      dot: 'bg-alert',
    },
  }[tier]

  const { Icon, label, tooltip, colors, dot } = config

  const sizeClasses = {
    sm: 'text-[9px] px-1.5 py-0.5 gap-1',
    md: 'text-[10px] px-2 py-1 gap-1.5',
    lg: 'text-xs px-2.5 py-1 gap-1.5',
  }[size]

  const iconSizes = { sm: 'w-3 h-3', md: 'w-3.5 h-3.5', lg: 'w-4 h-4' }[size]

  return (
    <div className="relative inline-flex">
      <button
        type="button"
        className={clsx(
          'inline-flex items-center rounded-full border font-bold uppercase tracking-wider',
          'transition-all duration-200 cursor-default',
          sizeClasses,
          colors,
          className
        )}
        onMouseEnter={() => setTooltipOpen(true)}
        onMouseLeave={() => setTooltipOpen(false)}
        onClick={() => setTooltipOpen((prev) => !prev)}
      >
        <Icon className={iconSizes} />
        <span>{score}</span>
        <span className="hidden sm:inline">{label}</span>
      </button>

      {/* Tooltip */}
      {showTooltip && tooltipOpen && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-ink-800 border border-ink-700 text-text-primary text-[10px] font-medium whitespace-nowrap shadow-tonal-lg animate-fade-in z-50">
          {tooltip}
          <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-px w-2 h-2 bg-ink-800 border-r border-b border-ink-700 rotate-45" />
        </div>
      )}
    </div>
  )
}
