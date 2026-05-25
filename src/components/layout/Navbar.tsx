'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Menu, X, Sun, Moon, Globe, LogOut, Settings, Award, Layers, Zap } from 'lucide-react'
import Button from '../ui/Button'

const LANGUAGES = [
  { code: 'english', name: 'English' },
  { code: 'hindi', name: 'हिन्दी' },
  { code: 'kannada', name: 'ಕನ್ನಡ' },
  { code: 'tamil', name: 'தமிழ்' },
  { code: 'telugu', name: 'తెలుగు' },
  { code: 'malayalam', name: 'മലയാളം' },
  { code: 'bengali', name: 'বাংলা' },
  { code: 'gujarati', name: 'ગુજરાતી' },
  { code: 'marathi', name: 'मराठी' },
]

export default function Navbar() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [darkMode, setDarkMode] = useState(false)
  const [langMenuOpen, setLangMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    // Track scroll for elevated navbar
    const handleScroll = () => setScrolled(window.scrollY > 8)
    window.addEventListener('scroll', handleScroll, { passive: true })

    // Check dark mode preference
    const isDark = document.documentElement.classList.contains('dark') || 
                   localStorage.getItem('theme') === 'dark'
    setDarkMode(isDark)
    if (isDark) {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }

    // Get current auth state
    const fetchUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      setUser(session?.user || null)
      if (session?.user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        setProfile(data)
      }
    }
    fetchUser()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setUser(session?.user || null)
      if (session?.user) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single()
        setProfile(data)
      } else {
        setProfile(null)
      }
    })

    // Register Service Worker for PWA
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => console.log('Service Worker registered:', reg.scope))
        .catch((err) => console.error('Service Worker registration failed:', err))
    }

    return () => {
      subscription.unsubscribe()
      window.removeEventListener('scroll', handleScroll)
    }
  }, [supabase])

  const toggleDarkMode = () => {
    const newDark = !darkMode
    setDarkMode(newDark)
    if (newDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }

  const changeLanguage = async (langCode: string) => {
    setLangMenuOpen(false)
    if (profile) {
      const { error } = await supabase
        .from('profiles')
        .update({ language_preference: langCode })
        .eq('id', user.id)

      if (!error) {
        setProfile({ ...profile, language_preference: langCode })
        router.refresh()
      }
    } else {
      // Local fallback for guest
      localStorage.setItem('guest_lang', langCode)
      router.refresh()
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setUserMenuOpen(false)
    router.push('/login')
    router.refresh()
  }

  const activeLang = profile?.language_preference || (typeof window !== 'undefined' && localStorage.getItem('guest_lang')) || 'english'
  const activeLangName = LANGUAGES.find(l => l.code === activeLang)?.name || 'English'

  const navLinks = [
    { href: '/', label: 'News', icon: '📰' },
    { href: '/stocks', label: 'Stocks', icon: '📈' },
    { href: '/digest', label: 'Digest', icon: '📬' },
    { href: '/subscription', label: 'Pro', icon: '⚡' },
  ]

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-500 ease-spring ${
        scrolled
          ? 'glass-heavy shadow-tonal-lg border-b border-slate-200/30 dark:border-slate-700/30'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Logo — Editorial typographic treatment */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="relative">
            <div className="w-8 h-8 rounded-xl gradient-brand flex items-center justify-center shadow-lg shadow-brand-500/20 group-hover:shadow-xl group-hover:shadow-brand-500/30 transition-all duration-300">
              <Zap className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-brand-600 via-brand-500 to-accent-500 bg-clip-text text-transparent font-display">
              Taza Khabar
            </span>
            <span className="text-[9px] font-black text-brand-500/60 dark:text-brand-400/60 uppercase tracking-[0.15em]">
              AI
            </span>
          </div>
        </Link>

        {/* Desktop Navigation — Editorial link styling */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const active = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href))
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-300 ${
                  active
                    ? 'text-brand-600 dark:text-brand-400 bg-brand-50/80 dark:bg-brand-950/40'
                    : 'text-slate-600 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-400 hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                {link.label}
                {active && (
                  <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-5 h-0.5 rounded-full gradient-brand" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5">
          
          {/* Language Selector */}
          <div className="relative">
            <button
              onClick={() => setLangMenuOpen(!langMenuOpen)}
              className="p-2 text-slate-500 dark:text-slate-400 hover:text-brand-500 dark:hover:text-brand-400 hover:bg-surface-container-high dark:hover:bg-surface-container-high rounded-xl transition-all duration-300 flex items-center gap-1.5 text-xs font-semibold"
            >
              <Globe className="w-4 h-4" />
              <span className="hidden sm:inline">{activeLangName}</span>
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 glass-heavy border border-slate-200/40 dark:border-slate-700/40 shadow-tonal-xl rounded-2xl p-1.5 space-y-0.5 animate-slide-in">
                <div className="px-3 py-1.5 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  Language
                </div>
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => changeLanguage(lang.code)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition-all duration-200 ${
                      activeLang === lang.code
                        ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-surface-container-high'
                    }`}
                  >
                    {lang.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Dark Mode Toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 text-slate-500 dark:text-slate-400 hover:text-brand-500 dark:hover:text-brand-400 hover:bg-surface-container-high dark:hover:bg-surface-container-high rounded-xl transition-all duration-300"
          >
            {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
          </button>

          {/* User Auth Menu */}
          {user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="w-9 h-9 rounded-xl gradient-brand text-white font-bold text-sm flex items-center justify-center shadow-md shadow-brand-500/20 hover:shadow-lg hover:shadow-brand-500/30 ring-2 ring-white/20 dark:ring-slate-900/40 active:scale-95 transition-all duration-300"
              >
                {profile?.full_name?.charAt(0).toUpperCase() || user.email?.charAt(0).toUpperCase() || 'U'}
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 glass-heavy border border-slate-200/40 dark:border-slate-700/40 shadow-tonal-xl rounded-2xl p-1.5 animate-slide-in">
                  <div className="px-3 py-2.5 border-b border-slate-200/30 dark:border-slate-700/30 mb-1">
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                      {profile?.full_name || 'Taza Khabar User'}
                    </p>
                    <p className="text-[10px] text-slate-400 truncate mt-0.5">{user.email}</p>
                    {profile?.subscription_tier && (
                      <span className="inline-flex items-center gap-1 text-[9px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded-lg mt-1.5 uppercase tracking-wider">
                        <Award className="w-2.5 h-2.5" />
                        {profile.subscription_tier} tier
                      </span>
                    )}
                  </div>

                  <Link
                    href="/settings"
                    onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-surface-container-high dark:hover:bg-surface-container-high rounded-xl transition-all"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Account Settings
                  </Link>

                  {profile?.subscription_tier === 'free' && (
                    <Link
                      href="/subscription"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:bg-brand-50/50 dark:hover:bg-brand-950/30 rounded-xl transition-all"
                    >
                      <Award className="w-3.5 h-3.5" />
                      Upgrade to Premium
                    </Link>
                  )}

                  {/* Admin Check */}
                  {user.id === '3741b072-5106-4444-9cf7-21a4f0a20bfd' || user.email === 'nevil@domain.com' ? (
                    <Link
                      href="/admin"
                      onClick={() => setUserMenuOpen(false)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold text-accent-600 dark:text-accent-400 hover:bg-accent-50/50 dark:hover:bg-accent-950/30 rounded-xl transition-all"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      Admin Control
                    </Link>
                  ) : null}

                  <div className="border-t border-slate-200/30 dark:border-slate-700/30 mt-1 pt-1">
                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs font-semibold text-rose-500 hover:bg-rose-50/50 dark:hover:bg-rose-950/20 rounded-xl transition-all"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link href="/login" className="hidden sm:inline">
              <Button size="sm">Sign In</Button>
            </Link>
          )}

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 md:hidden text-slate-500 dark:text-slate-400 hover:text-brand-500 hover:bg-surface-container-high rounded-xl transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

        </div>
      </div>

      {/* Mobile Drawer menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200/30 dark:border-slate-700/30 glass-heavy p-4 space-y-1 animate-slide-in">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${
                pathname === link.href
                  ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-surface-container-high'
              }`}
            >
              <span>{link.icon}</span>
              <span>{link.label}</span>
            </Link>
          ))}
          {!user && (
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="block pt-2"
            >
              <Button className="w-full">Sign In</Button>
            </Link>
          )}
        </div>
      )}
    </header>
  )
}
