import React from 'react'
import clsx from 'clsx'

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverEffect?: boolean
  glass?: boolean
}

export default function Card({ children, hoverEffect = true, glass = true, className, ...props }: CardProps) {
  return (
    <div
      className={clsx(
        'rounded-2xl border transition-all duration-300 overflow-hidden',
        {
          'glass shadow-tonal': glass,
          'bg-surface-container-lowest dark:bg-surface-container-low border-slate-200/40 dark:border-slate-700/40 shadow-tonal': !glass,
          'card-lift hover:border-brand-400/30 dark:hover:border-brand-400/20': hoverEffect,
        },
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
}
