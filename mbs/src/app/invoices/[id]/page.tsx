import { createClient } from '@/lib/supabase/server'
import { redirect, notFound } from 'next/navigation'
import { formatNaira, formatDate } from '@/lib/utils'
import { PaystackButton } from '@/components/payments/PaystackButton'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Invoice Detail' }

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { id } = await params
  const { data: invoice } = await supabase
    .from('invoices')
    .select('*, client:contacts(*)')
    .eq('id', id)
    .single()

  if (!invoice) notFound()

  const { data: business } = await supabase
    .from('businesses').select('*').eq('owner_id', user.id).single()

  const statusColors: Record<string, string> = {
    paid: 'bg-green-100 text-green-800', sent: 'bg-yellow-100 text-yellow-800',
    overdue: 'bg-red-100 text-red-800', draft: 'bg-surface-3 text-ink-3',
  }

  return (
    <div className="p-7 max-w-4xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-serif text-[28px] font-light text-ink">{invoice.invoice_number}</h1>
          <p className="text-xs text-ink-3 mt-1">Created {formatDate(invoice.created_at)}</p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColors[invoice.status]}`}>
            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
          </span>
          {invoice.status !== 'paid' && invoice.client?.email && (
            <PaystackButton
              invoiceId={invoice.id}
              invoiceNumber={invoice.invoice_number}
              amount={invoice.subtotal}
              email={invoice.client.email}
              clientName={invoice.client.full_name}
              businessName={business?.name ?? ''}
              includeVAT={invoice.vat_amount > 0}
              size="md"
            >
              Collect Payment
            </PaystackButton>
          )}
        </div>
      </div>

      {/* Invoice card */}
      <div className="bg-white border border-[var(--border-strong)] rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-8 flex justify-between items-start border-b border-gray-100">
          <div>
            <p className="font-serif text-2xl text-gold mb-1">{business?.name}</p>
            <p className="text-xs text-gray-400">RC {business?.rc_number ?? '—'} · {business?.email}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] tracking-[0.1em] uppercase text-gray-400">Invoice</p>
            <p className="font-serif text-3xl text-gray-800 my-1">{invoice.invoice_number}</p>
            <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${statusColors[invoice.status]}`}>
              {invoice.status}
            </span>
          </div>
        </div>

        {/* Bill to + dates */}
        <div className="px-8 py-5 flex justify-between border-b border-gray-100">
          <div>
            <p className="text-[9px] tracking-[0.1em] uppercase text-gray-400 mb-1">Bill To</p>
            <p className="text-sm font-medium text-gray-800">{invoice.client?.full_name}</p>
            <p className="text-xs text-gray-500">{invoice.client?.email}</p>
            {invoice.client?.company_name && (
              <p className="text-xs text-gray-500">{invoice.client.company_name}</p>
            )}
          </div>
          <div className="text-right">
            <div className="mb-2">
              <p className="text-[9px] tracking-[0.1em] uppercase text-gray-400">Issue Date</p>
              <p className="text-sm text-gray-700">{formatDate(invoice.issue_date, 'long')}</p>
            </div>
            <div>
              <p className="text-[9px] tracking-[0.1em] uppercase text-gray-400">Due Date</p>
              <p className="text-sm text-gray-700">{formatDate(invoice.due_date, 'long')}</p>
            </div>
          </div>
        </div>

        {/* Line items */}
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              {['Description', 'Qty', 'Unit Price', 'Amount'].map(h => (
                <th key={h} className="px-6 py-3 text-[10px] tracking-[0.07em] uppercase text-gray-400 text-left font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {((invoice.line_items as any[]) ?? []).map((item: any, i: number) => (
              <tr key={i} className="border-b border-gray-50">
                <td className="px-6 py-4 text-sm text-gray-700">{item.description}</td>
                <td className="px-6 py-4 text-sm text-gray-500 text-center">{item.qty}</td>
                <td className="px-6 py-4 text-sm text-gray-500">{formatNaira(item.unit_price)}</td>
                <td className="px-6 py-4 text-sm font-medium text-gray-800">{formatNaira(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="px-8 py-5 flex justify-end border-t border-gray-100">
          <div className="w-56 space-y-2">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span><span>{formatNaira(invoice.subtotal)}</span>
            </div>
            {invoice.vat_amount > 0 && (
              <div className="flex justify-between text-sm text-gray-500">
                <span>VAT (7.5%)</span><span>{formatNaira(invoice.vat_amount)}</span>
              </div>
            )}
            <div className="flex justify-between font-serif text-lg text-gold pt-2 border-t border-[var(--border)]">
              <span>Total Due</span><span>{formatNaira(invoice.total)}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div className="px-8 py-4 bg-gray-50 border-t border-gray-100">
            <p className="text-[10px] tracking-[0.07em] uppercase text-gray-400 mb-1">Notes</p>
            <p className="text-xs text-gray-600">{invoice.notes}</p>
          </div>
        )}
      </div>
    </div>
  )
}
