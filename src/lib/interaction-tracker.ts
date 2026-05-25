'use client'

import { createClient } from '@/lib/supabase/client'

/**
 * Interaction weight mapping (implicit feedback signals).
 * Higher weight = stronger signal of user interest.
 */
const INTERACTION_WEIGHTS: Record<string, number> = {
  view: 1,    // User opened an article
  read: 3,    // User spent 30+ seconds on article
  share: 5,   // User shared the article
  save: 4,    // User bookmarked/saved
  skip: -1,   // User scrolled past quickly
}

type EventType = 'view' | 'read' | 'share' | 'save' | 'skip'

/**
 * Track a user interaction with an article.
 * Called from the frontend when the user interacts with content.
 */
export function trackInteraction(
  articleId: string,
  eventType: EventType,
  sessionId?: string
) {
  // Run async without blocking UI
  const weight = INTERACTION_WEIGHTS[eventType] ?? 0
  const supabase = createClient()

  supabase.auth.getSession().then(({ data: { session } }) => {
    if (!session?.user) return // Only track for authenticated users

    supabase
      .from('user_interactions')
      .insert({
        user_id: session.user.id,
        article_id: articleId,
        event_type: eventType,
        weight,
        session_id: sessionId || `session-${Date.now()}`,
      })
      .then(({ error }) => {
        if (error) {
          console.error(`Interaction tracking failed (${eventType}):`, error)
        }
      })
  })
}

/**
 * Track "read" event — call this when user has been on an article for 30+ seconds.
 * Usage: call trackView() immediately on open, then set a 30s timeout to call trackRead().
 */
export function trackView(articleId: string) {
  trackInteraction(articleId, 'view')
}

export function trackRead(articleId: string) {
  trackInteraction(articleId, 'read')
}

export function trackShare(articleId: string) {
  trackInteraction(articleId, 'share')
}

export function trackSave(articleId: string) {
  trackInteraction(articleId, 'save')
}

export function trackSkip(articleId: string) {
  trackInteraction(articleId, 'skip')
}

/**
 * Get the total interaction count for the current user.
 * Used to determine when to switch from trending to personalized feed.
 */
export async function getInteractionCount(): Promise<number> {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session?.user) return 0

  const { count } = await supabase
    .from('user_interactions')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', session.user.id)

  return count || 0
}
