'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { toast } from 'sonner'

const STEPS = ['Account', 'Business Info', 'Industry', 'Registration', 'Done']

export default function OnboardingPage() {
  const [step, setStep]     = useState(0)
  const [saving, setSaving] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const [form, setForm] = useState({
    name: '', tradingName: '', phone: '', address: '',
    state: 'Lagos', industry: 'Technology & Software',
    businessType: 'llc', rcNumber: '', tin: '',
  })

  const set = (k: keyof typeof form, v: string) => setForm(p => ({ ...p, [k]: v }))

  const handleFinish = async () => {
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')
      const { error } = await supabase.from('businesses').update({
        name:           form.name,
        trading_name:   form.tradingName || undefined,
        phone:          form.phone,
        address:        { street: form.address, state: form.state, country: 'Nigeria' },
        industry:       form.industry,
        business_type:  form.businessType,
        rc_number:      form.rcNumber || undefined,
        tin:            form.tin || undefined,
        onboarding_done: true,
      }).eq('owner_id', user.id)
      if (error) throw error
      toast.success('Business set up! Redirecting to dashboard…')
      router.push('/dashboard')
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setSaving(false)
    }
  }

  const fi = (label: string, key: keyof typeof form, placeholder = '', type = 'text') => (
    <div>
      <label className="block text-[10px] tracking-[0.08em] uppercase text-ink-3 mb-1.5">{label}</label>
      <input type={type} value={form[key]} onChange={e => set(key, e.target.value)} placeholder={placeholder}
        className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold transition-colors"/>
    </div>
  )

  const steps = [
    null,
    <div key={1} className="space-y-4">
      {fi('Business / Company Name', 'name', 'NextGen Ventures Limited')}
      {fi('Trading Name (optional)',  'tradingName', 'NextGen Tech')}
      {fi('Business Phone',           'phone',       '+234 801 234 5678', 'tel')}
      {fi('Business Address',         'address',     '24 Adeola Odeku St, Victoria Island')}
      <div>
        <label className="block text-[10px] tracking-[0.08em] uppercase text-ink-3 mb-1.5">State</label>
        <select value={form.state} onChange={e => set('state', e.target.value)}
          className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold">
          {['Lagos','Abuja (FCT)','Rivers','Kano','Oyo','Anambra','Delta','Enugu','Kaduna'].map(s =>
            <option key={s}>{s}</option>)}
        </select>
      </div>
    </div>,
    <div key={2} className="space-y-4">
      <p className="text-sm text-ink-2 mb-2">Select your primary industry so we can tailor your compliance calendar and loan matches.</p>
      <div className="grid grid-cols-3 gap-2.5">
        {['Technology & Software','Finance & Fintech','Retail & Trade','Education','Healthcare','Agriculture','Logistics','Construction','Creative & Media'].map(ind => (
          <button key={ind} onClick={() => set('industry', ind)}
            className={`p-3 border rounded-lg text-xs text-left transition-all ${form.industry === ind ? 'border-gold bg-gold/10 text-gold font-medium' : 'border-[var(--border)] text-ink-2 hover:border-[var(--border-strong)]'}`}>
            {ind}
          </button>
        ))}
      </div>
      <div>
        <label className="block text-[10px] tracking-[0.08em] uppercase text-ink-3 mb-1.5">Business Type</label>
        <select value={form.businessType} onChange={e => set('businessType', e.target.value)}
          className="w-full px-3 py-2.5 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold">
          <option value="llc">Private Limited Company (LLC)</option>
          <option value="business_name">Business Name</option>
          <option value="sole">Sole Proprietorship</option>
          <option value="ngo">NGO / Incorporated Trustee</option>
        </select>
      </div>
    </div>,
    <div key={3} className="space-y-4">
      <div className="p-4 bg-gold/8 border border-gold/20 rounded-lg text-sm text-ink-2">
        Already registered? Add your CAC and TIN details to auto-populate your compliance profile.
        If not yet registered, leave blank — we'll walk you through it.
      </div>
      {fi('CAC RC / BN Number (optional)', 'rcNumber', 'RC 1234567')}
      {fi('TIN — Tax Identification Number (optional)', 'tin', '00234567-0001')}
    </div>,
    <div key={4} className="text-center py-8">
      <div className="text-5xl mb-4">🎉</div>
      <h2 className="font-serif text-2xl font-light text-ink mb-2">You're all set!</h2>
      <p className="text-sm text-ink-3 max-w-sm mx-auto mb-6">
        Your dashboard is ready. Your first actions: create an invoice, file any overdue PAYE, and check your compliance score.
      </p>
    </div>,
  ]

  return (
    <div className="min-h-screen bg-surface flex">
      {/* Sidebar */}
      <div className="w-52 bg-surface-2 border-r border-[var(--border)] flex flex-col p-5">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-7 h-7 bg-gold rounded-md flex items-center justify-center">
            <svg viewBox="0 0 14 14" fill="none" className="w-3.5 h-3.5">
              <rect x="1" y="1" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
              <rect x="8" y="1" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="1" y="8" width="5" height="5" rx="1" fill="white" opacity="0.6"/>
              <rect x="8" y="8" width="5" height="5" rx="1" fill="white" opacity="0.9"/>
            </svg>
          </div>
          <span className="font-serif text-base text-ink">My Business<span className="text-gold">Suite</span></span>
        </div>
        {STEPS.map((label, i) => (
          <div key={label} className={`flex items-center gap-2.5 px-2.5 py-2 rounded-md mb-1 text-xs ${
            i === step ? 'bg-gold/10 text-gold font-medium' : i < step ? 'text-ink-2' : 'text-ink-3'
          }`}>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] border ${
              i < step ? 'bg-gold border-gold text-white' :
              i === step ? 'border-gold text-gold' : 'border-[var(--border-strong)] text-ink-3'
            }`}>{i < step ? '✓' : i + 1}</div>
            {label}
          </div>
        ))}
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col">
        <div className="h-1 bg-surface-3">
          <div className="h-full bg-gold transition-all duration-500" style={{ width: `${(step / (STEPS.length - 1)) * 100}%` }} />
        </div>
        <div className="flex-1 flex flex-col justify-center px-16 py-10 max-w-2xl">
          <div className="mb-6">
            <p className="text-xs text-gold tracking-[0.12em] uppercase mb-2">Step {step + 1} of {STEPS.length}</p>
            <h1 className="font-serif text-3xl font-light text-ink">{STEPS[step]}</h1>
          </div>
          <div className="mb-8">{steps[step]}</div>
          <div className="flex gap-3">
            {step > 0 && (
              <Button variant="outline" onClick={() => setStep(s => s - 1)} className="px-6">← Back</Button>
            )}
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep(s => s + 1)} className="px-8">Continue →</Button>
            ) : (
              <Button onClick={handleFinish} loading={saving} className="px-8">Go to Dashboard →</Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
