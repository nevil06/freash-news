'use client'

import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'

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

export default function OnboardingForm() {
  const [step, setStep] = useState(1)
  const [name, setName] = useState('')
  const [language, setLanguage] = useState('english')
  const [interests, setInterests] = useState<string[]>([])
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    // Pre-populate name from auth user metadata if available
    const getSession = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const metadata = user.user_metadata
        if (metadata?.full_name || metadata?.name) {
          setName(metadata.full_name || metadata.name || '')
        }
      }
    }
    getSession()
  }, [supabase])

  const toggleInterest = (id: string) => {
    if (interests.includes(id)) {
      setInterests(interests.filter((i) => i !== id))
    } else {
      setInterests([...interests, id])
    }
  }

  const handleNextStep = () => {
    if (step === 1 && !name.trim()) {
      setError('Please tell us your name!')
      return
    }
    setError(null)
    setStep(step + 1)
  }

  const handlePrevStep = () => {
    setError(null)
    setStep(step - 1)
  }

  const handleSubmit = async () => {
    setLoading(true)
    setError(null)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        setError('Session expired. Please log in again.')
        setLoading(false)
        return
      }

      // Format phone number to E.164 if provided
      let formattedPhone = phone.trim()
      if (formattedPhone) {
        if (!formattedPhone.startsWith('+')) {
          if (formattedPhone.length === 10) {
            formattedPhone = `+91${formattedPhone}`
          } else {
            setError('Please enter a valid 10-digit phone number or international format (e.g. +91...)')
            setLoading(false)
            return
          }
        }
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          full_name: name,
          language_preference: language,
          interests: interests,
          phone_number: formattedPhone || null,
          whatsapp_opt_in: !!formattedPhone,
          onboarding_completed: true,
        })
        .eq('id', user.id)

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
      } else {
        router.push('/')
        router.refresh()
      }
    } catch (err) {
      setError('Failed to save profile. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="w-full max-w-xl p-8 bg-white/70 dark:bg-slate-900/70 backdrop-blur-lg border border-slate-200/50 dark:border-slate-800/50 shadow-2xl rounded-3xl transition-all duration-500">
      {/* Progress Bar */}
      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mb-8 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
          style={{ width: `${(step / 4) * 100}%` }}
        />
      </div>

      {error && (
        <div className="p-3 mb-6 bg-red-500/10 border border-red-500/20 text-red-500 text-sm rounded-xl text-center">
          {error}
        </div>
      )}

      {/* Step 1: Name */}
      {step === 1 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white font-display">What should we call you?</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Enter your name to personalize your experience</p>
          </div>

          <div>
            <input
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300 text-center"
              required
            />
          </div>

          <button
            onClick={handleNextStep}
            className="w-full py-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all duration-300"
          >
            Continue
          </button>
        </div>
      )}

      {/* Step 2: Language */}
      {step === 2 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white font-display">Select your language</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Choose which language you prefer for summaries and translations</p>
          </div>

          <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto pr-1">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                className={`p-4 border rounded-2xl font-medium transition-all duration-300 text-center ${
                  language === lang.code
                    ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-md shadow-indigo-500/5'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>

          <div className="flex gap-4 pt-2">
            <button
              onClick={handlePrevStep}
              className="w-1/3 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl font-bold transition-all active:scale-[0.98]"
            >
              Back
            </button>
            <button
              onClick={handleNextStep}
              className="w-2/3 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all duration-300"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Interests */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white font-display">Pick your interests</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2">We will prioritize news on topics you select</p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {INTEREST_TAGS.map((tag) => {
              const selected = interests.includes(tag.id)
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggleInterest(tag.id)}
                  className={`flex flex-col items-center justify-center p-4 border rounded-2xl gap-2 transition-all duration-300 active:scale-95 ${
                    selected
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shadow-md'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span className="text-2xl">{tag.icon}</span>
                  <span className="text-xs font-semibold text-center leading-tight">{tag.label}</span>
                </button>
              )
            })}
          </div>

          <div className="flex gap-4 pt-2">
            <button
              onClick={handlePrevStep}
              className="w-1/3 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl font-bold transition-all active:scale-[0.98]"
            >
              Back
            </button>
            <button
              onClick={handleNextStep}
              className="w-2/3 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all duration-300"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Phone (WhatsApp optional) */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-slate-800 dark:text-white font-display">Daily digest on WhatsApp?</h2>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Get a curated summary sent straight to your WhatsApp every morning (Optional)</p>
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 ml-1">
              WhatsApp Number
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">🇮🇳 +91</span>
              <input
                type="tel"
                placeholder="9876543210"
                value={phone.replace(/^\+91/, '')}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full pl-16 pr-5 py-4 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl text-lg text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all duration-300"
                maxLength={10}
              />
            </div>
            <p className="text-xs text-slate-400 dark:text-slate-500 italic mt-1.5 ml-1">
              *Twilio sandbox rules apply during development. Skip this if you do not want WhatsApp notifications.
            </p>
          </div>

          <div className="flex gap-4 pt-2">
            <button
              onClick={handlePrevStep}
              className="w-1/3 py-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl font-bold transition-all active:scale-[0.98]"
            >
              Back
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="w-2/3 py-4 bg-gradient-to-r from-indigo-500 to-purple-500 text-white rounded-2xl font-bold shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all duration-300 disabled:opacity-50"
            >
              {loading ? 'Completing setup...' : 'Finish Setup'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
