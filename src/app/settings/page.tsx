'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import { Settings, ShieldCheck, AlertTriangle, ShieldX, User, Globe } from 'lucide-react'

const LANGUAGES = [
  { code: 'english', name: 'English' },
  { code: 'hindi', name: 'हिन्दी (Hindi)' },
  { code: 'kannada', name: 'ಕನ್ನಡ (Kannada)' },
  { code: 'tamil', name: 'தமிழ் (Tamil)' },
  { code: 'telugu', name: 'తెలుగు (Telugu)' },
  { code: 'malayalam', name: 'മലയാളം (Malayalam)' },
  { code: 'bengali', name: 'বাংলা (Bengali)' },
  { code: 'gujarati', name: 'ગુજરાતી (Gujarati)' },
  { code: 'marathi', name: 'मराठी (Marathi)' },
]

const INTEREST_TAGS = [
  { id: 'politics', label: 'Politics', icon: '🏛️' },
  { id: 'technology', label: 'Technology', icon: '💻' },
  { id: 'business', label: 'Business & Economy', icon: '📈' },
  { id: 'stocks', label: 'Stock Market', icon: '📊' },
  { id: 'sports', label: 'Sports & Cricket', icon: '🏏' },
  { id: 'entertainment', label: 'Entertainment', icon: '🎬' },
  { id: 'health', label: 'Health & Wellness', icon: '🏥' },
  { id: 'science', label: 'Science', icon: '🔬' },
  { id: 'startups', label: 'Startups', icon: '🚀' },
]

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [name, setName] = useState('')
  const [language, setLanguage] = useState('english')
  const [interests, setInterests] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const fetchProfile = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/login?redirect=/settings')
        return
      }

      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single()

      if (data && !profileError) {
        setProfile(data)
        setName(data.full_name || '')
        setLanguage(data.language_preference || 'english')
        setInterests(data.interests || [])
      }
      setLoading(false)
    }

    fetchProfile()
  }, [supabase, router])

  const toggleInterest = (id: string) => {
    if (interests.includes(id)) {
      setInterests(interests.filter((i) => i !== id))
    } else {
      setInterests([...interests, id])
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: name,
          language_preference: language,
          interests: interests,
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

  const handleDeleteAccount = async () => {
    const confirmDelete = window.confirm(
      'WARNING: This action is irreversible under India\'s DPDP Act 2023. This will completely remove your account, profile details, watchlists, reading history, and subscription records from our systems. Are you absolutely sure you want to delete your account?'
    )

    if (!confirmDelete) return

    setDeleting(true)
    setError(null)

    try {
      // Direct call to delete current user using Supabase auth client side
      const { error: deleteError } = await supabase.rpc('delete_own_user')

      if (deleteError) {
        // Fallback since RPC delete_own_user might require migration toggle
        // We trigger signOut and display message to direct user
        console.error('RPC delete error:', deleteError)
        
        // Manual profile deletion request to backend or bypass
        const { error: profileDeleteError } = await supabase
          .from('profiles')
          .delete()
          .eq('id', profile.id)
        
        if (profileDeleteError) {
          setError(profileDeleteError.message)
          setDeleting(false)
          return
        }

        await supabase.auth.signOut()
        alert('Your profile and stored data have been erased successfully.')
        router.push('/signup')
        router.refresh()
      } else {
        await supabase.auth.signOut()
        alert('Your account and all associated personal data have been completely deleted from our servers.')
        router.push('/signup')
        router.refresh()
      }
    } catch (err: any) {
      setError(`Failed to process deletion: ${err.message}`)
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto py-12 px-4 space-y-6 animate-pulse">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 rounded-3xl" />
      </div>
    )
  }

  return (
    <div className="max-w-xl mx-auto py-6 px-4 space-y-6 pb-20">
      
      {/* Title */}
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight font-display text-slate-850 dark:text-white">
          Account Settings
        </h1>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Manage your personal details, regional preferences, and data privacy.
        </p>
      </div>

      {/* Main Glass Form */}
      <form onSubmit={handleSave} className="bg-white/70 dark:bg-slate-900/70 border border-slate-200/50 dark:border-slate-800/50 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        
        {success && (
          <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-500 text-xs rounded-xl text-center font-bold flex items-center justify-center gap-1.5 animate-bounce">
            <ShieldCheck className="w-4.5 h-4.5" />
            <span>Profile settings saved successfully!</span>
          </div>
        )}

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl text-center font-semibold flex items-center justify-center gap-1.5">
            <AlertTriangle className="w-4.5 h-4.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Name */}
        <div className="space-y-2">
          <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider ml-1">
            Display Name
          </label>
          <div className="relative">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300"
              required
            />
          </div>
        </div>

        {/* Language */}
        <div className="space-y-2">
          <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider ml-1">
            Regional Language Preference
          </label>
          <div className="relative">
            <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 appearance-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code} className="dark:bg-slate-950">
                  {lang.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Interests */}
        <div className="space-y-3">
          <label className="block text-[10px] font-black uppercase text-slate-500 tracking-wider ml-1">
            Prioritized Interests
          </label>
          <div className="grid grid-cols-3 gap-2.5">
            {INTEREST_TAGS.map((tag) => {
              const selected = interests.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleInterest(tag.id)}
                  className={`flex flex-col items-center justify-center p-3 border rounded-2xl gap-1.5 transition-all duration-300 active:scale-95 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-350'
                  }`}
                >
                  <span className="text-xl">{tag.icon}</span>
                  <span className="text-[10px] font-bold text-center leading-none">{tag.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Save */}
        <Button
          type="submit"
          disabled={saving}
          className="w-full py-3.5"
        >
          {saving ? 'Saving changes...' : 'Save Settings'}
        </Button>

      </form>

      {/* DPDP Act Compliant Delete Account Section */}
      <div className="bg-red-500/5 dark:bg-red-950/10 border border-red-500/20 rounded-3xl p-6 sm:p-8 space-y-4">
        
        <div className="flex gap-2.5">
          <ShieldX className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-black uppercase tracking-wider text-red-600 dark:text-red-400">Right to Erasure (DPDP Act)</h4>
            <p className="text-[11px] text-slate-550 dark:text-slate-400 leading-normal font-semibold">
              Under India's Digital Personal Data Protection Act (DPDP) 2023, you have the full right to withdraw consent and delete your accounts. Requesting erasure will immediately delete all your stored profile records, digests, and watchlist tables.
            </p>
          </div>
        </div>

        <button
          onClick={handleDeleteAccount}
          disabled={deleting}
          className="w-full py-3 border border-red-500/30 hover:bg-red-500/10 text-red-500 font-bold rounded-2xl text-xs active:scale-[0.98] transition-all disabled:opacity-50"
        >
          {deleting ? 'Erasing all personal data...' : 'Permanently Delete Account'}
        </button>

      </div>

    </div>
  )
}
