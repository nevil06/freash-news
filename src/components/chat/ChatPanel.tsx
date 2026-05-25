'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { MessageCircle, X, Send, Loader2, TrendingUp, AlertTriangle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import clsx from 'clsx'

interface Message {
  role: 'user' | 'bot'
  content: string
  timestamp: string
}

export default function ChatPanel() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [queriesUsed, setQueriesUsed] = useState(0)
  const [queryLimit, setQueryLimit] = useState(10)
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  // Check auth on mount
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setIsLoggedIn(!!session)
    })
  }, [supabase.auth])

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 350)
    }
  }, [isOpen])

  const sendMessage = useCallback(async (directQuery?: string) => {
    const query = (directQuery || input).trim()
    if (!query || loading) return

    setInput('')
    setError(null)

    // Add user message optimistically
    const userMsg: Message = { role: 'user', content: query, timestamp: new Date().toISOString() }
    setMessages(prev => [...prev, userMsg])
    setLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, sessionId }),
      })

      const data = await res.json()

      if (res.status === 401) {
        setError('Please log in to use the stock chatbot.')
        setLoading(false)
        return
      }

      if (res.status === 429) {
        setError(data.response || 'Daily query limit reached.')
      }

      if (data.sessionId) setSessionId(data.sessionId)
      if (data.queriesUsed != null) setQueriesUsed(data.queriesUsed)
      if (data.queryLimit != null) setQueryLimit(data.queryLimit)

      const botMsg: Message = {
        role: 'bot',
        content: data.response || 'Sorry, I couldn\'t process that.',
        timestamp: new Date().toISOString(),
      }
      setMessages(prev => [...prev, botMsg])
    } catch (err) {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [input, loading, sessionId])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  // Don't render for logged-out users
  if (!isLoggedIn) return null

  return (
    <>
      {/* Floating trigger button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 right-4 sm:bottom-6 sm:right-20 z-[9989] w-12 h-12 rounded-full bg-saffron-500 text-white shadow-glow-saffron flex items-center justify-center hover:bg-saffron-400 active:scale-95 transition-all duration-300"
          aria-label="Open stock chatbot"
        >
          <MessageCircle className="w-5 h-5" />
        </button>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 sm:bottom-6 sm:right-20 z-[9989] w-[360px] max-w-[calc(100vw-2rem)] h-[520px] max-h-[calc(100vh-8rem)] flex flex-col rounded-2xl overflow-hidden border border-ink-700/50 shadow-tonal-xl chat-panel">
          
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-ink-900 border-b border-ink-700/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full gradient-brand flex items-center justify-center">
                <TrendingUp className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">TazaBot</h3>
                <p className="text-[9px] text-text-muted font-semibold uppercase tracking-wider">
                  Stock Market Assistant
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Query counter */}
              <span className="text-[9px] font-bold text-text-muted bg-ink-800 px-2 py-0.5 rounded-full">
                {queriesUsed}/{queryLimit}
              </span>
              <button
                onClick={() => setIsOpen(false)}
                className="text-text-muted hover:text-text-primary transition-colors p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-ink-950">
            {/* Welcome message */}
            {messages.length === 0 && (
              <div className="text-center py-8 space-y-3">
                <div className="w-12 h-12 rounded-full gradient-brand mx-auto flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-text-primary">Hey! I&apos;m TazaBot 👋</h4>
                  <p className="text-[11px] text-text-secondary mt-1 max-w-[260px] mx-auto leading-relaxed">
                    Ask me about any Indian stock — why it moved, what&apos;s happening in the market, or what the latest news means for your portfolio.
                  </p>
                </div>
                {/* Quick suggestions */}
                <div className="space-y-1.5 pt-2">
                  {[
                    'Why did Reliance move today?',
                    'What happened to Nifty this week?',
                    'Tell me about TCS earnings',
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => sendMessage(suggestion)}
                      className="block w-full text-left text-[10px] font-semibold text-saffron-400 bg-saffron-500/10 border border-saffron-500/15 rounded-xl px-3 py-2 hover:bg-saffron-500/20 transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Message bubbles */}
            {messages.map((msg, i) => (
              <div
                key={i}
                className={clsx(
                  'flex',
                  msg.role === 'user' ? 'justify-end' : 'justify-start'
                )}
              >
                <div
                  className={clsx(
                    'max-w-[85%] px-3.5 py-2.5 text-xs leading-relaxed',
                    msg.role === 'user'
                      ? 'chat-bubble-user font-medium'
                      : 'chat-bubble-bot font-normal'
                  )}
                >
                  {msg.content}
                </div>
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex justify-start">
                <div className="chat-bubble-bot px-4 py-3 flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Error banner */}
          {error && (
            <div className="px-4 py-2 bg-alert/10 border-t border-alert/20 flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-alert shrink-0" />
              <p className="text-[10px] text-alert font-semibold flex-1">{error}</p>
              <button onClick={() => setError(null)} className="text-alert/60 hover:text-alert">
                <X className="w-3 h-3" />
              </button>
            </div>
          )}

          {/* Input area */}
          <div className="px-3 py-3 bg-ink-900 border-t border-ink-700/50">
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about any stock..."
                disabled={loading}
                maxLength={500}
                className="flex-1 bg-ink-800 border border-ink-700/50 rounded-xl px-3.5 py-2.5 text-xs text-text-primary placeholder:text-text-muted focus:outline-none focus:border-saffron-500/40 focus:ring-1 focus:ring-saffron-500/20 transition-all disabled:opacity-50"
              />
              <button
                onClick={sendMessage}
                disabled={!input.trim() || loading}
                className="w-9 h-9 rounded-xl bg-saffron-500 text-white flex items-center justify-center hover:bg-saffron-400 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all shrink-0"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
            <p className="text-[8px] text-text-muted mt-1.5 text-center font-medium">
              TazaBot provides information only, not investment advice. <span className="text-saffron-500/60">SEBI disclaimer applies.</span>
            </p>
          </div>
        </div>
      )}
    </>
  )
}
