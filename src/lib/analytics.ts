import { createClient } from '@/lib/supabase/client'

export function trackEvent(
  eventType: string,
  eventData: Record<string, any> = {}
) {
  // Check if consent has been explicitly granted by the user
  if (typeof window !== 'undefined') {
    const consent = localStorage.getItem('analytics_consent')
    if (consent !== 'accepted') return
  }

  const supabase = createClient()

  // Fire and forget - execute asynchronously without blocking main UI threads
  supabase.auth.getSession().then(({ data: { session } }) => {
    supabase
      .from('analytics_events')
      .insert({
        user_id: session?.user?.id || null,
        event_type: eventType,
        event_data: eventData,
      })
      .then(({ error }) => {
        if (error) {
          console.error(`Analytics dispatch failed for event ${eventType}:`, error)
        }
      })
  })
}
