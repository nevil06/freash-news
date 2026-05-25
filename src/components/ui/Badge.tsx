import React from 'react'
import clsx from 'clsx'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'ghost'
}

export default function Badge({ children, variant = 'primary', className, ...props }: BadgeProps) {
  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold tracking-wider transition-all duration-300 uppercase',
        {
          'bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20': variant === 'primary',
          'bg-surface-container-high text-slate-600 dark:text-slate-300 border border-slate-200/50 dark:border-slate-700/50': variant === 'secondary',
          'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20': variant === 'success',
          'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20': variant === 'warning',
          'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20': variant === 'danger',
          'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20': variant === 'info',
          'bg-transparent border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400': variant === 'ghost',
        },
        className
      )}
      {...props}
    >
      {children}
    </span>
  )
}
