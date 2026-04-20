'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { toast } from 'sonner'
import type { Metadata } from 'next'

export default function LoginPage() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
      router.push('/dashboard')
      router.refresh()
    } catch (err: any) {
      toast.error(err.message ?? 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-1">
            <div className="w-8 h-8 bg-gold rounded-lg flex items-center justify-center">
              <svg viewBox="0 0 14 14" fill="none" className="w-4 h-4">
                <rect x="1" y="1" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
                <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
                <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
                <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
              </svg>
            </div>
            <span className="font-serif text-xl text-ink">My Business<span className="text-gold">Suite</span></span>
          </div>
          <h1 className="font-serif text-2xl font-light text-ink mt-4">Welcome back</h1>
          <p className="text-xs text-ink-3 mt-1">Sign in to your business dashboard</p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="bg-surface-2 border border-[var(--border)] rounded-xl p-6">
          <div className="mb-4">
            <label className="block text-[10.5px] tracking-[0.07em] uppercase text-ink-3 mb-1.5">Email</label>
            <input
              type="email" required value={email} onChange={e => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold transition-colors"
              placeholder="you@business.ng"
            />
          </div>
          <div className="mb-5">
            <label className="block text-[10.5px] tracking-[0.07em] uppercase text-ink-3 mb-1.5">Password</label>
            <input
              type="password" required value={password} onChange={e => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold transition-colors"
              placeholder="••••••••"
            />
          </div>
          <Button type="submit" loading={loading} className="w-full justify-center py-2.5">
            Sign In →
          </Button>
        </form>

        <p className="text-center text-xs text-ink-3 mt-4">
          Don't have an account?{' '}
          <Link href="/register" className="text-gold hover:underline">Create one free</Link>
        </p>
      </div>
    </div>
  )
}
