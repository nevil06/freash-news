'use client'

import { useState } from 'react'
import { Play, Database, RefreshCw, BarChart2, Bell, MessageSquare, AlertCircle } from 'lucide-react'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

interface Stats {
  articles: number
  summaries: number
  interactions: number
  alerts: number
  sources: number
  chats: number
}

interface AdminDashboardClientProps {
  stats: Stats
}

export default function AdminDashboardClient({ stats: initialStats }: AdminDashboardClientProps) {
  const [stats, setStats] = useState(initialStats)
  const [loadingPipeline, setLoadingPipeline] = useState<string | null>(null)
  const [pipelineResults, setPipelineResults] = useState<Record<string, any>>({})
  const { addToast } = useToast()

  const runPipeline = async (name: string, endpoint: string) => {
    setLoadingPipeline(name)
    addToast(`Triggering pipeline: ${name}...`, 'info')
    try {
      const res = await fetch(endpoint)
      const data = await res.json()
      
      setPipelineResults((prev) => ({
        ...prev,
        [name]: {
          status: res.status,
          success: res.ok,
          timestamp: new Date().toLocaleTimeString(),
          data
        }
      }))

      if (res.ok) {
        addToast(`Pipeline ${name} completed successfully!`, 'success')
      } else {
        addToast(`Pipeline ${name} failed: ${data.error || 'Unknown error'}`, 'error')
      }
    } catch (err: any) {
      console.error(err)
      setPipelineResults((prev) => ({
        ...prev,
        [name]: {
          status: 500,
          success: false,
          timestamp: new Date().toLocaleTimeString(),
          data: { error: err.message || 'Network error' }
        }
      }))
      addToast(`Network error triggering pipeline ${name}.`, 'error')
    } finally {
      setLoadingPipeline(null)
    }
  }

  const pipelines = [
    {
      name: 'Fetch News',
      description: 'Fetch latest articles from all RSS feeds and NewsAPI.',
      endpoint: '/api/cron/fetch-news',
      color: 'from-blue-500/10 to-indigo-500/10 hover:border-blue-500/30'
    },
    {
      name: 'Summarize News',
      description: 'Run pgvector clustering and generate Gemini AI summaries.',
      endpoint: '/api/cron/summarize',
      color: 'from-saffron-500/10 to-amber-500/10 hover:border-saffron-500/30'
    },
    {
      name: 'Update Stocks & Alerts',
      description: 'Fetch stock prices from Alpha Vantage, record history, and trigger alerts.',
      endpoint: '/api/cron/update-stocks',
      color: 'from-emerald-500/10 to-teal-500/10 hover:border-emerald-500/30'
    },
    {
      name: 'Send Digest',
      description: 'Compile and send daily digests to WhatsApp and Email opt-in users.',
      endpoint: '/api/cron/send-digest',
      color: 'from-purple-500/10 to-pink-500/10 hover:border-purple-500/30'
    }
  ]

  const statCards = [
    { title: 'Articles', value: stats.articles, icon: Database, color: 'text-blue-500' },
    { title: 'AI Summaries', value: stats.summaries, icon: BarChart2, color: 'text-saffron-500' },
    { title: 'Opt-in Sources', value: stats.sources, icon: RefreshCw, color: 'text-teal-500' },
    { title: 'Interactions', value: stats.interactions, icon: ActivityIcon, color: 'text-purple-500' },
    { title: 'Price Alerts', value: stats.alerts, icon: Bell, color: 'text-amber-500' },
    { title: 'Chat Sessions', value: stats.chats, icon: MessageSquare, color: 'text-indigo-500' }
  ]

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Stats Grid */}
      <div className="lg:col-span-2 space-y-6">
        <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-200 flex items-center gap-2">
          <span>Database Summary</span>
        </h2>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {statCards.map((card) => {
            const Icon = card.icon
            return (
              <Card key={card.title} className="p-4 flex flex-col justify-between h-28 border border-ink-700/30">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-text-muted">
                    {card.title}
                  </span>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
                <div className="text-2xl font-black font-mono tracking-tight text-slate-800 dark:text-white">
                  {card.value.toLocaleString()}
                </div>
              </Card>
            )
          })}
        </div>

        {/* Pipeline Execution Details Log */}
        <div className="space-y-4 pt-4">
          <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-200">
            Pipeline Output Console
          </h2>
          
          <div className="bg-ink-950 border border-ink-700/50 rounded-2xl p-4 font-mono text-xs text-text-secondary h-64 overflow-y-auto space-y-3">
            {Object.keys(pipelineResults).length === 0 ? (
              <div className="text-center py-20 text-ink-500 flex flex-col items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                <span>Console empty. Trigger a pipeline on the right to see live JSON outputs here.</span>
              </div>
            ) : (
              Object.entries(pipelineResults).map(([name, log]) => (
                <div key={name} className="border-b border-ink-700/30 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-black text-saffron-400">{name}</span>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] px-1.5 py-0.2 rounded font-black ${
                        log.success ? 'bg-market-up/10 text-market-up' : 'bg-market-down/10 text-market-down'
                      }`}>
                        HTTP {log.status}
                      </span>
                      <span className="text-[9px] text-ink-500">{log.timestamp}</span>
                    </div>
                  </div>
                  <pre className="p-2 bg-ink-900 rounded-lg overflow-x-auto text-[10px] leading-relaxed max-h-36">
                    {JSON.stringify(log.data, null, 2)}
                  </pre>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Control Panel */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold font-display text-slate-800 dark:text-slate-200">
          Manual Triggers
        </h2>

        <div className="space-y-4">
          {pipelines.map((p) => (
            <div 
              key={p.name} 
              className={`p-5 rounded-2xl border border-ink-700/30 bg-gradient-to-br ${p.color} transition-all duration-300 flex flex-col justify-between gap-4`}
            >
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">{p.name}</h3>
                <p className="text-[10px] text-text-secondary leading-normal font-medium">{p.description}</p>
              </div>
              <Button
                size="sm"
                onClick={() => runPipeline(p.name, p.endpoint)}
                disabled={loadingPipeline !== null}
                className="w-full flex items-center justify-center gap-2 shadow-sm font-bold active:scale-[0.98]"
              >
                {loadingPipeline === p.name ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                <span>{loadingPipeline === p.name ? 'Running...' : 'Execute'}</span>
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function ActivityIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}
