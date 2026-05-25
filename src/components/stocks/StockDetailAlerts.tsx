'use client'

import { useState } from 'react'
import { Bell, BellOff, Trash2, Plus } from 'lucide-react'
import PriceAlertModal from './PriceAlertModal'
import clsx from 'clsx'

interface StockDetailAlertsProps {
  ticker: string
  companyName: string
  currentPrice: number
  existingAlerts: any[]
  isLoggedIn: boolean
}

export default function StockDetailAlerts({
  ticker,
  companyName,
  currentPrice,
  existingAlerts,
  isLoggedIn,
}: StockDetailAlertsProps) {
  const [showModal, setShowModal] = useState(false)
  const [alerts, setAlerts] = useState(existingAlerts)
  const [deleting, setDeleting] = useState<string | null>(null)

  const handleDelete = async (alertId: string) => {
    setDeleting(alertId)
    try {
      const res = await fetch(`/api/stocks/alerts?id=${alertId}`, { method: 'DELETE' })
      if (res.ok) {
        setAlerts(prev => prev.filter(a => a.id !== alertId))
      }
    } catch (err) {
      console.error('Failed to delete alert:', err)
    } finally {
      setDeleting(null)
    }
  }

  if (!isLoggedIn) {
    return (
      <div className="glass border border-ink-700/30 rounded-2xl p-5 text-center">
        <BellOff className="w-6 h-6 text-text-muted mx-auto mb-2" />
        <p className="text-xs font-bold text-text-primary">Price Alerts</p>
        <p className="text-[10px] text-text-muted mt-1">Log in to set price alerts and get notified when this stock hits your target.</p>
      </div>
    )
  }

  return (
    <>
      <div className="glass border border-ink-700/30 rounded-2xl p-5 shadow-tonal-lg space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-saffron-400" />
            <h3 className="text-xs font-black text-text-primary uppercase tracking-wider">Price Alerts</h3>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg gradient-brand text-white text-[10px] font-bold hover:opacity-90 active:scale-95 transition-all"
          >
            <Plus className="w-3 h-3" />
            New Alert
          </button>
        </div>

        {alerts.length === 0 ? (
          <p className="text-[10px] text-text-muted font-medium text-center py-3">
            No active alerts for {ticker.replace('.BSE', '')}. Create one to get notified!
          </p>
        ) : (
          <div className="space-y-2">
            {alerts.map((alert) => (
              <div
                key={alert.id}
                className="flex items-center justify-between bg-ink-800/40 border border-ink-700/20 rounded-xl px-4 py-3"
              >
                <div>
                  <p className="text-xs font-bold text-text-primary">
                    {alert.alert_type === 'above' && '📈 Price above '}
                    {alert.alert_type === 'below' && '📉 Price below '}
                    {alert.alert_type === 'change_percent' && '📊 Change exceeds '}
                    <span className="font-mono text-saffron-400">
                      {alert.alert_type === 'change_percent' 
                        ? `${alert.target_value}%`
                        : `₹${Number(alert.target_value).toLocaleString('en-IN')}`
                      }
                    </span>
                  </p>
                  <p className="text-[9px] text-text-muted mt-0.5 font-semibold">
                    Notify via: {alert.notification_channel?.join(', ') || 'push'}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(alert.id)}
                  disabled={deleting === alert.id}
                  className="text-text-muted hover:text-alert transition-colors p-1.5 disabled:opacity-40"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Price Alert Modal */}
      <PriceAlertModal
        ticker={ticker}
        companyName={companyName}
        currentPrice={currentPrice}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onCreated={() => {
          // Refresh alerts (simple approach: would ideally use router.refresh)
          window.location.reload()
        }}
      />
    </>
  )
}
