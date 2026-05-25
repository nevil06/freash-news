'use client'

import { useState, useEffect } from 'react'
import { Star } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

interface WatchlistButtonProps {
  ticker: string
  companyName: string
}

export default function WatchlistButton({ ticker, companyName }: WatchlistButtonProps) {
  const [active, setActive] = useState(false)
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const checkStatus = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user || null)

      if (session?.user) {
        const { data } = await supabase
          .from('stock_watchlist')
          .select('id')
          .eq('user_id', session.user.id)
          .eq('ticker', ticker)
          .maybeSingle()

        setActive(!!data)
      }
    }
    checkStatus()
  }, [supabase, ticker])

  const handleToggle = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    if (!user) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`)
      return
    }

    setLoading(true)
    try {
      if (active) {
        // Delete watch item
        const { error } = await supabase
          .from('stock_watchlist')
          .delete()
          .eq('user_id', user.id)
          .eq('ticker', ticker)

        if (!error) {
          setActive(false)
          router.refresh()
        }
      } else {
        // Insert watch item
        const { error } = await supabase
          .from('stock_watchlist')
          .insert({
            user_id: user.id,
            ticker,
            company_name: companyName,
          })

        if (!error) {
          setActive(true)
          router.refresh()
        }
      }
    } catch (err) {
      console.error('Error toggling stock watchlist:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className={`p-2 border rounded-xl active:scale-90 transition-all ${
        active
          ? 'bg-amber-500/10 border-amber-500/20 text-amber-500'
          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 hover:text-slate-650'
      }`}
      title={active ? 'Remove from watchlist' : 'Add to watchlist'}
    >
      <Star className={`w-4.5 h-4.5 ${active ? 'fill-amber-500' : ''}`} />
    </button>
  )
}
