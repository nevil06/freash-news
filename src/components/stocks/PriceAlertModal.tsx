'use client'

import { useState } from 'react'
import { X, Bell, TrendingUp, TrendingDown, Percent } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'

interface PriceAlertModalProps {
  ticker: string
  companyName: string
  currentPrice: number
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
}

const ALERT_TYPES = [
  { value: 'above', label: 'Price goes above', icon: TrendingUp, color: 'text-market-up' },
  { value: 'below', label: 'Price drops below', icon: TrendingDown, color: 'text-market-down' },
  { value: 'change_percent', label: 'Change exceeds %', icon: Percent, color: 'text-saffron-400' },
] as const

export default function PriceAlertModal({
  ticker,
  companyName,
  currentPrice,
  isOpen,
  onClose,
  onCreated,
}: PriceAlertModalProps) {
  const [alertType, setAlertType] = useState<string>('above')
  const [targetValue, setTargetValue] = useState('')
  const [channels, setChannels] = useState<string[]>(['push'])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    const value = parseFloat(targetValue)
    if (isNaN(value) || value <= 0) {
      setError('Please enter a valid target value.')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/stocks/alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker,
          alert_type: alertType,
          target_value: value,
          notification_channel: channels,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error || 'Failed to create alert.')
      } else {
        setSuccess(true)
        onCreated?.()
        setTimeout(() => {
          onClose()
          setSuccess(false)
          setTargetValue('')
        }, 1500)
      }
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const toggleChannel = (ch: string) => {
    setChannels(prev =>
      prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]
    )
  }

  return (
    <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Modal */}
      <div className="relative w-full max-w-md glass border border-ink-700/50 rounded-2xl shadow-tonal-xl animate-fade-up overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-ink-700/30">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl gradient-brand flex items-center justify-center">
              <Bell className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-text-primary">Set Price Alert</h3>
              <p className="text-[10px] text-text-muted font-semibold">
                {companyName} ({ticker})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text-primary transition-colors p-1"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Current price */}
          <div className="text-center py-2">
            <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Current Price</p>
            <p className="text-2xl font-bold font-mono text-text-primary mt-1">
              ₹{currentPrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </p>
          </div>

          {/* Alert type selector */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-text-muted">
              Alert when
            </label>
            <div className="grid grid-cols-3 gap-2">
              {ALERT_TYPES.map((type) => {
                const Icon = type.icon
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setAlertType(type.value)}
                    className={clsx(
                      'flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all duration-200',
                      alertType === type.value
                        ? 'border-saffron-500/40 bg-saffron-500/10'
                        : 'border-ink-700/30 bg-ink-800/50 hover:border-ink-600'
                    )}
                  >
                    <Icon className={clsx('w-4 h-4', alertType === type.value ? type.color : 'text-text-muted')} />
                    <span className={clsx(
                      'text-[9px] font-bold text-center',
                      alertType === type.value ? 'text-text-primary' : 'text-text-muted'
                    )}>
                      {type.label}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Target value input */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-text-muted">
              {alertType === 'change_percent' ? 'Change percentage' : 'Target price (₹)'}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted font-bold text-sm">
                {alertType === 'change_percent' ? '%' : '₹'}
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder={alertType === 'change_percent' ? '5.0' : currentPrice.toFixed(2)}
                className="w-full pl-9 pr-4 py-3 bg-ink-800 border border-ink-700/50 rounded-xl text-sm font-mono text-text-primary placeholder:text-text-muted/50 focus:outline-none focus:border-saffron-500/40 focus:ring-1 focus:ring-saffron-500/20 transition-all"
                required
              />
            </div>
          </div>

          {/* Notification channels */}
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-text-muted">
              Notify via
            </label>
            <div className="flex gap-2">
              {['push', 'whatsapp', 'email'].map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => toggleChannel(ch)}
                  className={clsx(
                    'px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-wider transition-all',
                    channels.includes(ch)
                      ? 'border-saffron-500/30 bg-saffron-500/10 text-saffron-400'
                      : 'border-ink-700/30 text-text-muted hover:text-text-secondary'
                  )}
                >
                  {ch === 'push' ? '🔔 Push' : ch === 'whatsapp' ? '💬 WhatsApp' : '📧 Email'}
                </button>
              ))}
            </div>
          </div>

          {/* Error / Success */}
          {error && (
            <p className="text-[10px] text-alert font-semibold text-center bg-alert/10 border border-alert/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
          {success && (
            <p className="text-[10px] text-market-up font-bold text-center bg-market-up/10 border border-market-up/20 rounded-xl px-3 py-2 animate-bounce-subtle">
              ✅ Alert created! We&apos;ll notify you when triggered.
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !targetValue}
            className="w-full py-3 rounded-xl gradient-brand text-white font-bold text-sm hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all"
          >
            {loading ? 'Creating alert...' : 'Set Alert'}
          </button>
        </form>
      </div>
    </div>
  )
}
