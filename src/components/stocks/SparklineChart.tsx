'use client'

import { useRef, useEffect } from 'react'

interface SparklineChartProps {
  data: number[]
  width?: number
  height?: number
  positive?: boolean
  className?: string
}

/**
 * Lightweight sparkline chart rendered on <canvas>.
 * No external charting library needed — just draws a smooth line
 * from an array of price points.
 */
export default function SparklineChart({
  data,
  width = 80,
  height = 28,
  positive = true,
  className = '',
}: SparklineChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || data.length < 2) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Handle high-DPI displays
    const dpr = window.devicePixelRatio || 1
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    // Clear
    ctx.clearRect(0, 0, width, height)

    // Calculate bounds
    const min = Math.min(...data)
    const max = Math.max(...data)
    const range = max - min || 1
    const padding = 2

    const effectiveHeight = height - padding * 2
    const stepX = (width - padding * 2) / (data.length - 1)

    // Map data to canvas coordinates
    const points = data.map((value, i) => ({
      x: padding + i * stepX,
      y: padding + effectiveHeight - ((value - min) / range) * effectiveHeight,
    }))

    // Draw gradient fill
    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    if (positive) {
      gradient.addColorStop(0, 'rgba(0, 200, 150, 0.15)')
      gradient.addColorStop(1, 'rgba(0, 200, 150, 0)')
    } else {
      gradient.addColorStop(0, 'rgba(255, 69, 96, 0.15)')
      gradient.addColorStop(1, 'rgba(255, 69, 96, 0)')
    }

    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)

    // Smooth curve using quadratic bezier
    for (let i = 1; i < points.length; i++) {
      const midX = (points[i - 1].x + points[i].x) / 2
      const midY = (points[i - 1].y + points[i].y) / 2
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, midX, midY)
    }
    // Final point
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y)

    // Fill area under the curve
    ctx.lineTo(points[points.length - 1].x, height)
    ctx.lineTo(points[0].x, height)
    ctx.closePath()
    ctx.fillStyle = gradient
    ctx.fill()

    // Draw the line
    ctx.beginPath()
    ctx.moveTo(points[0].x, points[0].y)
    for (let i = 1; i < points.length; i++) {
      const midX = (points[i - 1].x + points[i].x) / 2
      const midY = (points[i - 1].y + points[i].y) / 2
      ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, midX, midY)
    }
    ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y)
    ctx.strokeStyle = positive ? '#00C896' : '#FF4560'
    ctx.lineWidth = 1.5
    ctx.stroke()

    // Draw endpoint dot
    const lastPoint = points[points.length - 1]
    ctx.beginPath()
    ctx.arc(lastPoint.x, lastPoint.y, 2, 0, Math.PI * 2)
    ctx.fillStyle = positive ? '#00C896' : '#FF4560'
    ctx.fill()
  }, [data, width, height, positive])

  if (data.length < 2) {
    return <div className={`w-[${width}px] h-[${height}px] ${className}`} />
  }

  return (
    <canvas
      ref={canvasRef}
      style={{ width, height }}
      className={className}
    />
  )
}
