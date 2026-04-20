'use client'
import { useState, useCallback, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { cn } from '@/lib/utils'

interface PaystackButtonProps {
  invoiceId:     string
  invoiceNumber: string
  amount:        number   // in Naira
  email:         string
  clientName:    string
  businessName:  string
  includeVAT?:   boolean
  vatRate?:      number
  onSuccess?:    (reference: string) => void
  onClose?:      () => void
  onError?:      (error: Error) => void
  variant?:      'primary' | 'outline'
  size?:         'sm' | 'md' | 'lg'
  children?:     React.ReactNode
}

export function PaystackButton({
  invoiceId, invoiceNumber, amount, email, clientName, businessName,
  includeVAT = true, vatRate = 0.075,
  onSuccess, onClose, onError,
  variant = 'primary', size = 'md', children,
}: PaystackButtonProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'processing' | 'success' | 'error'>('idle')
  const supabase = createClient()

  // Load Paystack inline JS
  useEffect(() => {
    if (document.getElementById('paystack-inline')) return
    const s = document.createElement('script')
    s.id = 'paystack-inline'; s.src = 'https://js.paystack.co/v2/inline.js'; s.async = true
    document.body.appendChild(s)
    return () => document.getElementById('paystack-inline')?.remove()
  }, [])

  // Watch for webhook confirmation via Supabase Realtime
  useEffect(() => {
    if (!invoiceId) return
    const channel = supabase
      .channel(`invoice-${invoiceId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'invoices', filter: `id=eq.${invoiceId}` },
        (payload) => {
          if (payload.new.status === 'paid') {
            setStatus('success')
            onSuccess?.(payload.new.paystack_reference)
          }
        })
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [invoiceId, supabase, onSuccess])

  const handlePay = useCallback(async () => {
    setStatus('loading')
    try {
      const vatAmount  = includeVAT ? amount * vatRate : 0
      const totalKobo  = Math.round((amount + vatAmount) * 100)
      const reference  = `MBS-${invoiceNumber}-${Date.now().toString(36).toUpperCase()}`

      // Register reference on invoice
      await supabase.from('invoices').update({
        paystack_reference: reference,
        payment_link: `https://paystack.com/pay/${reference}`,
      }).eq('id', invoiceId)

      setStatus('processing')
      const Pop = (window as any).PaystackPop
      if (!Pop) throw new Error('Paystack JS not loaded')

      Pop.setup({
        key:      process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY,
        email, amount: totalKobo, currency: 'NGN', ref: reference,
        channels: ['card', 'bank', 'ussd', 'qr', 'bank_transfer'],
        label:    `${businessName} — ${invoiceNumber}`,
        metadata: {
          invoice_id: invoiceId, invoice_number: invoiceNumber,
          client_name: clientName, business_name: businessName,
          custom_fields: [
            { display_name: 'Invoice', variable_name: 'invoice_number', value: invoiceNumber },
          ],
        },
        callback: async (response: { reference: string }) => {
          setStatus('success')
          // Belt-and-suspenders verify (webhook is primary)
          await fetch('/api/payments/verify', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ reference: response.reference }),
          }).catch(console.warn)
          onSuccess?.(response.reference)
        },
        onClose: () => {
          if (status !== 'success') setStatus('idle')
          onClose?.()
        },
      }).openIframe()
    } catch (err) {
      setStatus('error')
      onError?.(err instanceof Error ? err : new Error('Payment failed'))
      setTimeout(() => setStatus('idle'), 3000)
    }
  }, [invoiceId, invoiceNumber, amount, email, clientName, businessName, includeVAT, vatRate, onSuccess, onClose, onError, supabase, status])

  const base = 'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]'
  const variants = {
    primary: 'bg-gold text-white hover:opacity-90',
    outline: 'border border-[var(--border-strong)] text-ink-2 hover:bg-surface-2',
  }
  const sizes = { sm: 'px-3 py-1.5 text-xs', md: 'px-4 py-2 text-sm', lg: 'px-6 py-3 text-base' }
  const isDisabled = status === 'loading' || status === 'processing' || status === 'success'

  return (
    <button onClick={handlePay} disabled={isDisabled} className={cn(base, variants[variant], sizes[size])}>
      {status === 'loading' || status === 'processing'
        ? <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg> Processing…</>
        : status === 'success'
        ? <>✓ Payment confirmed</>
        : children ?? 'Pay with Paystack'}
    </button>
  )
}
