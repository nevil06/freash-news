import React from 'react'
import clsx from 'clsx'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size?: 'sm' | 'md' | 'lg'
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        'inline-flex items-center justify-center font-semibold transition-all duration-300 ease-spring active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-ring',
        {
          // Primary — Gradient with ambient glow
          'gradient-brand text-white shadow-lg shadow-brand-500/20 hover:shadow-xl hover:shadow-brand-500/30 hover:brightness-110 rounded-xl':
            variant === 'primary',
          // Secondary — Tonal surface
          'bg-surface-container-high hover:bg-surface-container-highest text-slate-700 dark:text-slate-200 rounded-xl shadow-tonal':
            variant === 'secondary',
          // Outline — Ghost border (Architectural Ledger)
          'border border-slate-200/60 dark:border-slate-700/60 hover:border-brand-400/40 dark:hover:border-brand-400/40 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 text-slate-700 dark:text-slate-200 rounded-xl':
            variant === 'outline',
          // Ghost
          'hover:bg-slate-100/80 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400 rounded-xl':
            variant === 'ghost',
          // Danger
          'bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20 rounded-xl':
            variant === 'danger',
          'px-3.5 py-1.5 text-xs gap-1.5': size === 'sm',
          'px-5 py-2.5 text-sm gap-2': size === 'md',
          'px-7 py-3.5 text-base gap-2.5': size === 'lg',
        },
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
