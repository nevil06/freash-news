import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import AdminDashboardClient from './AdminDashboardClient'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // Strict Admin Check
  const isAdmin = user && (user.id === '3741b072-5106-4444-9cf7-21a4f0a20bfd' || user.email === 'nevil@domain.com')
  if (!isAdmin) {
    redirect('/')
  }

  // Fetch quick database stats for the dashboard
  const [
    { count: articleCount },
    { count: summaryCount },
    { count: interactionCount },
    { count: alertCount },
    { count: sourceCount },
    { count: chatCount }
  ] = await Promise.all([
    supabaseAdmin.from('articles').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('summaries').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('user_interactions').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('stock_alerts').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('news_sources').select('*', { count: 'exact', head: true }),
    supabaseAdmin.from('chat_sessions').select('*', { count: 'exact', head: true })
  ])

  const stats = {
    articles: articleCount || 0,
    summaries: summaryCount || 0,
    interactions: interactionCount || 0,
    alerts: alertCount || 0,
    sources: sourceCount || 0,
    chats: chatCount || 0
  }

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight font-display bg-gradient-to-r from-saffron-500 to-saffron-300 bg-clip-text text-transparent">
          Admin Control Center
        </h1>
        <p className="text-sm font-semibold text-text-secondary">
          Monitor system stats and trigger background pipelines manually.
        </p>
      </div>

      <AdminDashboardClient stats={stats} />
    </div>
  )
}
