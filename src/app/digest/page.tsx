'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Bell, ShieldCheck, Mail, MessageSquare, AlertCircle } from 'lucide-react'

export default function DigestPage() {
  const [profile, setProfile] = useState<any>(null)
  const [whatsappOptIn, setWhatsappOptIn] = useState(false)
  const [emailOptIn, setEmailOptIn] = useState(false)
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login?redirect=/digest')
        return
      }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (data && !profileError) {
        setProfile(data)
        setWhatsappOptIn(data.whatsapp_opt_in)
        setEmailOptIn(data.email_digest_opt_in)
        setPhone(data.phone_number ? data.phone_number.replace(/^\+91/, '') : '')
      }
      setLoading(false)
    }

    fetchProfile()
  }, [supabase, router])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      let formattedPhone = phone.trim()
      if (whatsappOptIn && !formattedPhone) {
        setError('Please enter a phone number if opting in for WhatsApp delivery.')
        setSaving(false)
        return
      }

      if (formattedPhone) {
        if (!formattedPhone.startsWith('+')) {
          if (formattedPhone.length === 10) {
            formattedPhone = `+91${formattedPhone}`
          } else {
            setError('Please enter a valid 10-digit mobile number.')
            setSaving(false)
            return
          }
        }
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          whatsapp_opt_in: whatsappOptIn,
          email_digest_opt_in: emailOptIn,
          phone_number: formattedPhone || null,
        })
        .eq('id', profile.id)

      if (updateError) {
        setError(updateError.message)
      } else {
        setSuccess(true)
        router.refresh()
      }
    } catch (err) {
      setError('An unexpected error occurred.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-64 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto py-6 px-4 space-y-6 pb-20">
      
      {/* Title */}
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight font-display text-slate-850 dark:text-white">
          Delivery Preferences
        </h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Get your customized 60-word news summaries delivered to your channels.
        </p>
      </div>

      {/* Main Glass Form */}
      <form onSubmit={handleSave} className="glass border border-slate-200/30 dark:border-slate-700/30 rounded-2xl p-6 sm:p-8 shadow-tonal-xl space-y-6">
        
        {success && (
          <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-500 text-xs rounded-xl text-center font-bold flex items-center justify-center gap-1.5 animate-bounce">
            <ShieldCheck className="w-4.5 h-4.5" />
            <span>Preferences updated successfully!</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl text-center font-semibold flex items-center justify-center gap-1.5">
            <AlertCircle className="w-4.5 h-4.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Channels */}
        <div className="space-y-4">
          
          {/* Email Opt In */}
          <div className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/30">
            <div className="flex gap-3 min-w-0">
              <Mail className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">Email Newsletter</h4>
                <p className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5 font-semibold">
                  Receive today's top stories in a beautifully formatted HTML email every morning.
                </p>
              </div>
            </div>
            
            <input
              type="checkbox"
              checked={emailOptIn}
              onChange={(e) => setEmailOptIn(e.target.checked)}
              className="h-5 w-5 rounded border-slate-300 dark:border-slate-800 text-brand-500 focus:ring-brand-500 focus:ring-offset-0 shrink-0 accent-brand-500 active:scale-95 cursor-pointer"
            />
          </div>

          {/* WhatsApp Opt In */}
          <div className="flex flex-col gap-4 p-4 rounded-2xl bg-slate-50/50 dark:bg-slate-950/30 border border-slate-100 dark:border-slate-800/30">
            
            <div className="flex items-start justify-between gap-4">
              <div className="flex gap-3 min-w-0">
                <MessageSquare className="w-5 h-5 text-green-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <h4 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">WhatsApp Digest</h4>
                  <p className="text-[10px] text-slate-450 dark:text-slate-400 mt-0.5 font-semibold">
                    Get an instant plain text morning briefing of your interest topics directly on WhatsApp.
                  </p>
                </div>
              </div>
              
              <input
                type="checkbox"
                checked={whatsappOptIn}
                onChange={(e) => setWhatsappOptIn(e.target.checked)}
                className="h-5 w-5 rounded border-slate-300 dark:border-slate-800 text-brand-500 focus:ring-brand-500 focus:ring-offset-0 shrink-0 accent-brand-500 active:scale-95 cursor-pointer"
              />
            </div>

            {/* Sub-phone field */}
            {whatsappOptIn && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/50 space-y-2 animate-in slide-in-from-top-3 duration-250">
                <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider ml-1">
                  WhatsApp Mobile Number
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">🇮🇳 +91</span>
                  <input
                    type="tel"
                    placeholder="9876543210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    className="w-full pl-16 pr-4 py-3 bg-surface-container-lowest dark:bg-surface-container border border-slate-200/40 dark:border-slate-700/30 rounded-xl text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-400/50 transition-all duration-300"
                    maxLength={10}
                    required={whatsappOptIn}
                  />
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Pro features check */}
        {profile?.subscription_tier === 'free' && whatsappOptIn && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <p className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold leading-relaxed">
              ⚠️ <strong>Pro Plan feature:</strong> WhatsApp delivery is a premium service. Opting in now will register your preferences, but you must upgrade to active Pro/Premium tier on the pricing page for morning delivery.
            </p>
          </div>
        )}

        {/* Submit */}
        <Button
          type="submit"
          disabled={saving}
          className="w-full py-3.5"
        >
          {saving ? 'Updating preferences...' : 'Save Preferences'}
        </Button>

      </form>

    </div>
  )
}
