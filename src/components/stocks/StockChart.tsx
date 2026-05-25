'use client'

import { useMemo } from 'react'

interface StockChartProps {
  basePrice: number
  changePercent: number
  height?: number
}

export default function StockChart({ basePrice, changePercent, height = 80 }: StockChartProps) {
  const points = useMemo(() => {
    // Generate a beautiful, pseudo-random price path back-dating 10 points
    const steps = 10
    const values: number[] = []
    let current = basePrice

    const isPositive = changePercent >= 0
    const trendPerStep = (basePrice * (changePercent / 100)) / steps

    // Retroactively generate points
    for (let i = 0; i <= steps; i++) {
      values.unshift(Number(current.toFixed(2)))
      
      // Calculate previous price adding minor variance
      const variance = (Math.random() - 0.5) * (basePrice * 0.005)
      current = current - trendPerStep - variance
    }

    // Map values to coordinates
    const min = Math.min(...values)
    const max = Math.max(...values)
    const range = max - min || 1

    const width = 200
    const coords = values.map((val, idx) => {
      const x = (idx / steps) * width
      const y = height - ((val - min) / range) * (height - 16) - 8
      return `${x},${y}`
    })

    return {
      path: `M ${coords.join(' L ')}`,
      fillPath: `M 0,${height} L ${coords.join(' L ')} L 200,${height} Z`,
      isPositive
    }
  }, [basePrice, changePercent, height])

  const strokeColor = points.isPositive ? '#10b981' : '#ef4444' // Emerald green vs Red
  const gradientId = `chart-gradient-${basePrice}-${changePercent}`.replace(/\./g, '')

  return (
    <svg viewBox={`0 0 200 ${height}`} className="w-full h-full overflow-visible">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.15" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      
      {/* Shaded Area */}
      <path d={points.fillPath} fill={`url(#${gradientId})`} />

      {/* Sparkline Path */}
      <path
        d={points.path}
        fill="none"
        stroke={strokeColor}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
