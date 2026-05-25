import SignupForm from '@/components/auth/SignupForm'
import { Suspense } from 'react'

export default function SignupPage() {
  return (
    <div className="relative min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Visual background gradients */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-brand-500/10 blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-accent-500/10 blur-3xl -z-10 animate-pulse" style={{ animationDelay: '1s' }} />

      <Suspense fallback={
        <div className="w-full max-w-md p-8 bg-white/70 dark:bg-slate-900/70 backdrop-blur-lg border border-slate-200/50 dark:border-slate-800/50 shadow-2xl rounded-2xl animate-pulse flex flex-col items-center justify-center space-y-4">
          <div className="h-8 w-32 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-4 w-48 bg-slate-200 dark:bg-slate-800 rounded-lg" />
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-xl mt-6" />
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
          <div className="h-12 w-full bg-slate-200 dark:bg-slate-800 rounded-xl" />
        </div>
      }>
        <SignupForm />
      </Suspense>
    </div>
  )
}
