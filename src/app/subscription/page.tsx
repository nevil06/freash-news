import { createClient } from '@/lib/supabase/server'
import Card from '@/components/ui/Card'
import RazorpayButton from '@/components/subscription/RazorpayButton'
import Badge from '@/components/ui/Badge'
import { ShieldCheck, Award, MessageSquare, Newspaper, TrendingUp, Sparkles } from 'lucide-react'
import Link from 'next/link'

export const dynamic = 'force-dynamic'

export default async function SubscriptionPage() {
  const supabase = await createClient()

  // Fetch current user and their profile to show their active plan
  const { data: { user } } = await supabase.auth.getUser()

  let activeTier = 'free'
  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('subscription_tier')
      .eq('id', user.id)
      .single()

    if (profile?.subscription_tier) {
      activeTier = profile.subscription_tier
    }
  }

  const plans = [
    {
      id: 'free',
      name: 'Free Reader',
      price: '₹0',
      description: 'Standard access to Indian news intelligence.',
      icon: Newspaper,
      features: [
        '60-word news summaries',
        '2 regional translations/day',
        'Standard infinite feed',
        'Basic categorization',
      ],
      popular: false,
    },
    {
      id: 'pro',
      name: 'Pro Aggregator',
      price: '₹29',
      description: 'Deeper intelligence and unlimited actions.',
      icon: TrendingUp,
      features: [
        'Everything in Free Reader',
        'Unlimited regional translations',
        'Stock dashboard access',
        'AI Jargon-Free stock move explainer',
        'Ad-free experience',
      ],
      popular: true,
    },
    {
      id: 'premium',
      name: 'Premium Member',
      price: '₹49',
      description: 'Maximum delivery and priority updates.',
      icon: Sparkles,
      features: [
        'Everything in Pro Aggregator',
        'Daily WhatsApp briefing digest',
        'Daily HTML Email briefing newsletter',
        'Priority news crawler updates (15m)',
        'Beta access to new AI features',
      ],
      popular: false,
    },
  ]

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-20">
      
      {/* Title */}
      <div className="text-center space-y-3 mt-8">
        <h1 className="text-4xl font-extrabold tracking-tight font-display bg-gradient-to-r from-slate-900 via-slate-800 to-brand-600 dark:from-white dark:via-slate-200 dark:to-brand-400 bg-clip-text text-transparent sm:text-5xl">
          Upgrade your Intelligence
        </h1>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Support independent Indian news aggregation and unlock premium delivery channels. Cancel anytime.
        </p>
      </div>

      {/* Grid of plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch pt-4">
        {plans.map((plan) => {
          const Icon = plan.icon
          const isActive = activeTier === plan.id

          return (
            <Card
              key={plan.id}
              hoverEffect={true}
              glass={true}
              className={`flex flex-col relative h-full bg-white/40 dark:bg-slate-900/40 ${
                plan.popular 
                  ? 'border-brand-500/50 dark:border-brand-500/50 ring-2 ring-brand-500/10' 
                  : 'border-slate-200/40 dark:border-slate-700/40'
              }`}
            >
              
              {/* Popular Badge ribbon */}
              {plan.popular && (
                <div className="absolute top-4 right-4">
                  <Badge variant="primary" className="uppercase font-black text-[9px] tracking-widest px-2.5 py-1">
                    Most Popular
                  </Badge>
                </div>
              )}

              {/* Top details */}
              <div className="p-6 sm:p-8 flex-grow space-y-6">
                
                {/* Icon & Plan Name */}
                <div className="space-y-2">
                  <div className="p-2 gradient-brand-subtle text-brand-500 dark:text-brand-400 border border-brand-500/10 w-fit rounded-xl">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold font-display text-slate-800 dark:text-white">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-450 dark:text-slate-400 leading-normal font-semibold">
                    {plan.description}
                  </p>
                </div>

                {/* Price */}
                <div className="flex items-baseline">
                  <span className="text-4xl font-extrabold text-slate-950 dark:text-white font-display">
                    {plan.price}
                  </span>
                  <span className="text-xs font-semibold text-slate-450 dark:text-slate-400 ml-1">
                    / month
                  </span>
                </div>

                {/* Features Checklist */}
                <ul className="space-y-3 pt-4 border-t border-slate-100 dark:border-slate-850">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-650 dark:text-slate-350 font-semibold leading-relaxed">
                      <ShieldCheck className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

              </div>

              {/* Call to action */}
              <div className="p-6 bg-surface-container-low dark:bg-surface-container border-t border-slate-100/30 dark:border-slate-700/20 mt-auto">
                {isActive ? (
                  <div className="w-full text-center py-2.5 text-xs font-black uppercase text-green-600 bg-green-500/10 rounded-xl border border-green-500/20 tracking-wider">
                    Your Active Plan
                  </div>
                ) : plan.id === 'free' ? (
                  <Link href={user ? '/' : '/login?redirect=/subscription'} className="block">
                    <button className="w-full py-2.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs active:scale-[0.98] transition-all">
                      {user ? 'Go to Feed' : 'Get Started'}
                    </button>
                  </Link>
                ) : user ? (
                  <RazorpayButton plan={plan.id as 'pro' | 'premium'} price={plan.price} />
                ) : (
                  <Link href={`/login?redirect=/subscription`} className="block">
                    <button className="w-full py-2.5 gradient-brand text-white rounded-xl text-xs font-black active:scale-[0.98] transition-all uppercase tracking-wider shadow-lg shadow-brand-500/20">
                      Sign in to Upgrade
                    </button>
                  </Link>
                )}
              </div>

            </Card>
          )
        })}
      </div>

    </div>
  )
}
