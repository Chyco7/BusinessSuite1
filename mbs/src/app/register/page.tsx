'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { toast } from 'sonner'

export default function RegisterPage() {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', businessName: '', phone: '' })
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email, password: form.password,
        options: { data: { full_name: form.fullName, phone: form.phone } },
      })
      if (error) throw error
      if (data.user) {
        // Create business profile
        const { error: bizError } = await supabase.from('businesses').insert({
          owner_id: data.user.id, name: form.businessName,
          email: form.email, plan: 'free',
        })
        if (bizError) throw bizError
      }
      toast.success('Account created! Setting up your dashboard…')
      router.push('/onboarding')
    } catch (err: any) {
      toast.error(err.message ?? 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const field = (key: keyof typeof form, label: string, type = 'text', placeholder = '') => (
    <div className="mb-4">
      <label className="block text-[10.5px] tracking-[0.07em] uppercase text-ink-3 mb-1.5">{label}</label>
      <input
        type={type} required value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
        placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold transition-colors"
      />
    </div>
  )

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2.5">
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
          <h1 className="font-serif text-2xl font-light text-ink mt-4">Create your account</h1>
          <p className="text-xs text-ink-3 mt-1">Free forever · No credit card</p>
        </div>

        <form onSubmit={handleRegister} className="bg-surface-2 border border-[var(--border)] rounded-xl p-6">
          {field('fullName',     'Full Name',     'text',     'Adaeze Okonkwo')}
          {field('businessName', 'Business Name', 'text',     'NextGen Ventures Ltd')}
          {field('email',        'Email',         'email',    'you@business.ng')}
          {field('phone',        'Phone (WhatsApp)','tel',    '+234 801 234 5678')}
          {field('password',     'Password',      'password', '8+ characters')}
          <Button type="submit" loading={loading} className="w-full justify-center py-2.5">
            Create Account →
          </Button>
          <p className="text-center text-[10px] text-ink-3 mt-3">
            By registering you agree to our{' '}
            <Link href="/terms" className="text-gold hover:underline">Terms</Link> &amp;{' '}
            <Link href="/privacy" className="text-gold hover:underline">Privacy Policy</Link>
          </p>
        </form>

        <p className="text-center text-xs text-ink-3 mt-4">
          Already have an account?{' '}
          <Link href="/login" className="text-gold hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
