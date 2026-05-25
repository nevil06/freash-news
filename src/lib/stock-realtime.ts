'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

interface StockData {
  ticker: string
  name: string
  current_price: number
  change_percent: number
  volume?: number
  last_updated?: string
}

/**
 * React hook for subscribing to real-time price updates from the Supabase `stocks` table.
 * Automatically handles connection, subscription, and cleanup.
 * 
 * @param initialStocks Initial stock data to display before real-time updates arrive.
 * @returns Array of live stock data.
 */
export function useStocksRealtime(initialStocks: StockData[]): StockData[] {
  const [stocks, setStocks] = useState<StockData[]>(initialStocks)
  const supabase = createClient()

  // Keep state in sync with initialStocks changes (e.g. on page loads)
  useEffect(() => {
    setStocks(initialStocks)
  }, [initialStocks])

  useEffect(() => {
    // 1. Subscribe to updates on the `stocks` table
    const channel = supabase
      .channel('stocks-realtime-updates')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'stocks',
        },
        (payload) => {
          const updatedStock = payload.new as any
          if (!updatedStock) return

          setStocks((prev) =>
            prev.map((s) => {
              // Match ticker (Alpha Vantage suffixes like .BSE might be present or absent, handle robustly)
              const matchTicker = s.ticker.split('.')[0] === updatedStock.ticker.split('.')[0]
              if (matchTicker) {
                return {
                  ...s,
                  current_price: Number(updatedStock.current_price),
                  change_percent: Number(updatedStock.change_percent),
                  volume: updatedStock.volume ? Number(updatedStock.volume) : s.volume,
                  last_updated: updatedStock.last_updated,
                }
              }
              return s
            })
          )

          // Trigger visual price flashes (handled by CSS animations like price-up / price-down)
          const element = document.getElementById(`stock-price-${updatedStock.ticker.split('.')[0]}`)
          if (element) {
            const oldPrice = parseFloat(element.innerText.replace(/[^0-9.-]+/g, ''))
            const newPrice = Number(updatedStock.current_price)
            if (newPrice > oldPrice) {
              element.classList.remove('price-down', 'price-up')
              void element.offsetWidth // Trigger reflow
              element.classList.add('price-up')
            } else if (newPrice < oldPrice) {
              element.classList.remove('price-down', 'price-up')
              void element.offsetWidth // Trigger reflow
              element.classList.add('price-down')
            }
          }
        }
      )
      .subscribe()

    // 2. Cleanup subscription on unmount
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  return stocks
}

/**
 * React hook for subscribing to a single stock's real-time updates.
 */
export function useSingleStockRealtime(ticker: string, initialStock: StockData | null): StockData | null {
  const [stock, setStock] = useState<StockData | null>(initialStock)
  const supabase = createClient()

  useEffect(() => {
    setStock(initialStock)
  }, [initialStock])

  useEffect(() => {
    if (!ticker) return

    const channel = supabase
      .channel(`stock-${ticker}-realtime`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'stocks',
          filter: `ticker=eq.${ticker}`,
        },
        (payload) => {
          const updatedStock = payload.new as any
          if (!updatedStock) return

          setStock((prev) => {
            if (!prev) return null
            return {
              ...prev,
              current_price: Number(updatedStock.current_price),
              change_percent: Number(updatedStock.change_percent),
              volume: updatedStock.volume ? Number(updatedStock.volume) : prev.volume,
              last_updated: updatedStock.last_updated,
            }
          })

          const element = document.getElementById(`stock-price-${ticker}`)
          if (element) {
            const oldPrice = parseFloat(element.innerText.replace(/[^0-9.-]+/g, ''))
            const newPrice = Number(updatedStock.current_price)
            if (newPrice > oldPrice) {
              element.classList.remove('price-down', 'price-up')
              void element.offsetWidth
              element.classList.add('price-up')
            } else if (newPrice < oldPrice) {
              element.classList.remove('price-down', 'price-up')
              void element.offsetWidth
              element.classList.add('price-down')
            }
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [ticker, supabase])

  return stock
}
