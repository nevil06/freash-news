'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Button from '../ui/Button'
import { ShieldCheck, Award } from 'lucide-react'

declare global {
  interface Window { Razorpay: any }
}

interface RazorpayButtonProps {
  plan: 'pro' | 'premium'
  price: string
}

export default function RazorpayButton({ plan, price }: RazorpayButtonProps) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()

  const handleSubscribe = async () => {
    setLoading(true)

    try {
      // Step 1: Create subscription record on our backend API
      const res = await fetch('/api/subscription/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Failed to initialize payment.')
      }

      // Step 2: If mock credentials returned, simulate successful payment directly
      if (data.mock) {
        alert(`[DEV MODE]: Simulating Razorpay checkout for ${plan} plan. Creating mock active profile record...`)
        
        // Simulating webhook action directly in dev mode
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { error } = await supabase
            .from('profiles')
            .update({ subscription_tier: plan })
            .eq('id', user.id)

          if (!error) {
            alert(`Subscription successfully activated! Welcome to Fresh News ${plan.toUpperCase()}!`)
            window.location.reload()
          } else {
            console.error('Mock profile update error:', error)
          }
        }
        setLoading(false)
        return
      }

      // Step 3: Open live Razorpay checkout
      const options = {
        key: data.razorpayKeyId,
        subscription_id: data.subscriptionId,
        name: 'Fresh News',
        description: `${plan.charAt(0).toUpperCase() + plan.slice(1)} news subscription plan`,
        image: '/icons/icon-192.png',
        theme: { color: '#6366f1' },
        handler: function (response: any) {
          // Razorpay payment completed
          alert(`Payment received successfully! Activating your ${plan} subscription tier...`)
          window.location.reload()
        },
        modal: {
          ondismiss: function () {
            setLoading(false)
          }
        }
      }

      const rzp = new window.Razorpay(options)
      rzp.open()
      
    } catch (error: any) {
      console.error('Razorpay process failed:', error)
      alert(`Could not process payment: ${error.message}`)
      setLoading(false)
    }
  }

  return (
    <>
      {/* Load Razorpay script asynchronously */}
      <script src="https://checkout.razorpay.com/v1/checkout.js" async />
      
      <Button
        onClick={handleSubscribe}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 py-3.5"
      >
        <Award className="w-5 h-5 shrink-0" />
        <span>{loading ? 'Processing payment...' : `Upgrade now — ${price}/mo`}</span>
      </Button>
    </>
  )
}
