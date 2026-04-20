'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useCreateInvoice } from '@/hooks/useInvoices'
import { calculateVAT } from '@/lib/vat/calculator'
import { formatNaira } from '@/lib/utils'
import { Button } from '@/components/ui/Button'
import { toast } from 'sonner'

interface LineItem { description: string; qty: number; unit_price: number; amount: number }

export default function NewInvoicePage() {
  const router = useRouter()
  const createInvoice = useCreateInvoice()

  const [form, setForm] = useState({
    clientName: '', clientEmail: '', invoiceNumber: 'INV-0001',
    issueDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    notes: '', includeVAT: true,
  })
  const [lines, setLines] = useState<LineItem[]>([
    { description: '', qty: 1, unit_price: 0, amount: 0 },
  ])

  const updateLine = (i: number, field: keyof LineItem, value: string | number) => {
    setLines(prev => prev.map((l, idx) => {
      if (idx !== i) return l
      const updated = { ...l, [field]: value }
      updated.amount = updated.qty * updated.unit_price
      return updated
    }))
  }

  const subtotal = lines.reduce((s, l) => s + l.amount, 0)
  const { vatAmount, total } = calculateVAT(subtotal, form.includeVAT ? 0.075 : 0)

  const handleSubmit = async (status: 'draft' | 'sent') => {
    if (!lines.some(l => l.description && l.amount > 0)) {
      toast.error('Add at least one line item')
      return
    }
    try {
      await createInvoice.mutateAsync({
        line_items:   lines,
        due_date:     form.dueDate,
        issue_date:   form.issueDate,
        notes:        form.notes || undefined,
        status,
      } as any)
      router.push('/invoices')
    } catch {}
  }

  return (
    <div className="p-7 max-w-5xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-serif text-[28px] font-light text-ink">New Invoice</h1>
          <p className="text-xs text-ink-3 mt-1">Fill in the details below</p>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_320px] gap-5">
        {/* Left — form */}
        <div className="space-y-5">
          <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-5">
            <h2 className="font-serif text-base font-light text-ink mb-4 pb-3 border-b border-[var(--border)]">Client & Details</h2>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Client Name',     key: 'clientName',     placeholder: 'Acme Corp Ltd' },
                { label: 'Client Email',    key: 'clientEmail',    placeholder: 'accounts@acme.ng' },
                { label: 'Invoice Number',  key: 'invoiceNumber',  placeholder: 'INV-0001' },
                { label: 'Issue Date',      key: 'issueDate',      type: 'date' },
                { label: 'Due Date',        key: 'dueDate',        type: 'date' },
              ].map(f => (
                <div key={f.key}>
                  <label className="block text-[10px] tracking-[0.08em] uppercase text-ink-3 mb-1.5">{f.label}</label>
                  <input
                    type={f.type ?? 'text'}
                    value={(form as any)[f.key]}
                    onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                    placeholder={f.placeholder}
                    className="w-full px-3 py-2 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold transition-colors"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Line items */}
          <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-5">
            <h2 className="font-serif text-base font-light text-ink mb-4 pb-3 border-b border-[var(--border)]">Line Items</h2>
            <div className="grid grid-cols-[3fr_1fr_1fr_1fr_28px] gap-2 mb-2">
              {['Description', 'Qty', 'Unit Price', 'Amount', ''].map(h => (
                <div key={h} className="text-[10px] tracking-[0.07em] uppercase text-ink-3">{h}</div>
              ))}
            </div>
            {lines.map((line, i) => (
              <div key={i} className="grid grid-cols-[3fr_1fr_1fr_1fr_28px] gap-2 mb-2 items-center">
                <input value={line.description} onChange={e => updateLine(i, 'description', e.target.value)}
                  placeholder="Service description"
                  className="px-2.5 py-2 bg-surface border border-[var(--border)] rounded text-sm text-ink outline-none focus:border-gold"/>
                <input type="number" value={line.qty} min={1} onChange={e => updateLine(i, 'qty', +e.target.value)}
                  className="px-2.5 py-2 bg-surface border border-[var(--border)] rounded text-sm text-ink text-center outline-none focus:border-gold"/>
                <input type="number" value={line.unit_price} onChange={e => updateLine(i, 'unit_price', +e.target.value)}
                  className="px-2.5 py-2 bg-surface border border-[var(--border)] rounded text-sm text-ink outline-none focus:border-gold"/>
                <div className="px-2.5 py-2 text-sm font-medium text-gold">{formatNaira(line.amount)}</div>
                <button onClick={() => setLines(p => p.filter((_, idx) => idx !== i))}
                  className="text-ink-3 hover:text-red-600 transition-colors text-base">×</button>
              </div>
            ))}
            <button onClick={() => setLines(p => [...p, { description: '', qty: 1, unit_price: 0, amount: 0 }])}
              className="mt-2 text-xs text-gold hover:underline flex items-center gap-1">
              + Add line item
            </button>
            <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-1.5">
              <div className="flex justify-between text-sm text-ink-3">
                <span>Subtotal</span><span>{formatNaira(subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-ink-3 items-center">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={form.includeVAT}
                    onChange={e => setForm(p => ({ ...p, includeVAT: e.target.checked }))}
                    className="accent-gold"/>
                  VAT (7.5%)
                </label>
                <span>{formatNaira(vatAmount)}</span>
              </div>
              <div className="flex justify-between font-serif text-lg text-gold pt-1">
                <span>Total Due</span><span>{formatNaira(total)}</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-5">
            <label className="block text-[10px] tracking-[0.08em] uppercase text-ink-3 mb-1.5">Notes (optional)</label>
            <textarea value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
              rows={3} placeholder="Payment terms, thank-you note…"
              className="w-full px-3 py-2 bg-surface border border-[var(--border-strong)] rounded-md text-sm text-ink outline-none focus:border-gold resize-none transition-colors"/>
          </div>
        </div>

        {/* Right — actions */}
        <div className="space-y-4">
          <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-5 sticky top-4">
            <h2 className="font-serif text-base font-light text-ink mb-4 pb-3 border-b border-[var(--border)]">Actions</h2>
            <div className="space-y-2.5">
              <Button onClick={() => handleSubmit('sent')} loading={createInvoice.isPending}
                className="w-full justify-center py-2.5">
                Send Invoice →
              </Button>
              <Button variant="outline" onClick={() => handleSubmit('draft')} loading={createInvoice.isPending}
                className="w-full justify-center py-2.5">
                Save as Draft
              </Button>
            </div>
            <div className="mt-4 p-3 bg-surface rounded-lg">
              <p className="text-[10px] text-ink-3 leading-relaxed">
                Sending will generate a PDF and email the invoice to your client with a Paystack payment link.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
