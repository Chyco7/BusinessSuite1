import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { formatNaira, formatDate, daysUntil } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Invoices' }

const statusStyles: Record<string, string> = {
  paid:      'bg-green-100 text-green-800',
  sent:      'bg-yellow-100 text-yellow-800',
  overdue:   'bg-red-100 text-red-800',
  draft:     'bg-surface-3 text-ink-3',
  cancelled: 'bg-surface-3 text-ink-3',
}

export default async function InvoicesPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses').select('id').eq('owner_id', user.id).single()
  if (!business) redirect('/onboarding')

  const params = await searchParams
  let q = supabase
    .from('invoices')
    .select('*, client:contacts(full_name, company_name)', { count: 'exact' })
    .eq('business_id', business.id)
    .order('created_at', { ascending: false })

  if (params.status) q = q.eq('status', params.status)

  const { data: invoices, count } = await q

  // Stats
  const allInvoices = await supabase.from('invoices').select('status,total').eq('business_id', business.id)
  const stats = (allInvoices.data ?? []).reduce(
    (a, i) => ({
      total:   a.total   + i.total,
      paid:    a.paid    + (i.status === 'paid'    ? i.total : 0),
      pending: a.pending + (i.status === 'sent'    ? i.total : 0),
      overdue: a.overdue + (i.status === 'overdue' ? i.total : 0),
    }),
    { total: 0, paid: 0, pending: 0, overdue: 0 }
  )

  const tabs = [
    { label: 'All',     value: '' },
    { label: 'Paid',    value: 'paid' },
    { label: 'Pending', value: 'sent' },
    { label: 'Overdue', value: 'overdue' },
    { label: 'Draft',   value: 'draft' },
  ]

  return (
    <div className="p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-serif text-[28px] font-light text-ink">Invoices</h1>
          <p className="text-xs text-ink-3 mt-1">{count ?? 0} invoices · {formatNaira(stats.total, true)} total invoiced</p>
        </div>
        <Link href="/invoices/new"
          className="px-4 py-2 text-sm font-medium text-white bg-gold rounded-md hover:opacity-90 transition-opacity">
          + New Invoice
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3.5 mb-6">
        {[
          { label: 'Total Invoiced', value: formatNaira(stats.total, true) },
          { label: 'Collected',      value: formatNaira(stats.paid,    true), green: true },
          { label: 'Pending',        value: formatNaira(stats.pending, true) },
          { label: 'Overdue',        value: formatNaira(stats.overdue, true), red: stats.overdue > 0 },
        ].map(s => (
          <div key={s.label} className="bg-surface-2 border border-[var(--border)] rounded-xl p-4">
            <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2">{s.label}</p>
            <p className={`font-serif text-2xl font-light ${s.green ? 'text-green-700' : s.red ? 'text-red-700' : 'text-ink'}`}>
              {s.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 border-b border-[var(--border)]">
        {tabs.map(tab => (
          <Link key={tab.value}
            href={tab.value ? `/invoices?status=${tab.value}` : '/invoices'}
            className={`px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              params.status === tab.value || (!params.status && !tab.value)
                ? 'border-gold text-gold'
                : 'border-transparent text-ink-3 hover:text-ink-2'
            }`}>
            {tab.label}
          </Link>
        ))}
      </div>

      {/* Table */}
      <div className="bg-surface-2 border border-[var(--border)] rounded-xl overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {['Invoice #', 'Client', 'Amount', 'Issue Date', 'Due Date', 'Status', ''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] tracking-[0.07em] uppercase text-ink-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(invoices ?? []).length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-ink-3">
                No invoices yet. <Link href="/invoices/new" className="text-gold hover:underline">Create your first one →</Link>
              </td></tr>
            ) : (invoices ?? []).map(inv => {
              const due = daysUntil(inv.due_date)
              return (
                <tr key={inv.id} className="border-b border-[var(--border)] last:border-0 hover:bg-surface-3 transition-colors">
                  <td className="px-4 py-3.5">
                    <Link href={`/invoices/${inv.id}`} className="text-sm font-medium text-gold hover:underline">
                      {inv.invoice_number}
                    </Link>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-ink">
                    {inv.client?.full_name ?? 'Unknown'}<br/>
                    <span className="text-xs text-ink-3">{inv.client?.company_name}</span>
                  </td>
                  <td className="px-4 py-3.5 font-serif text-[15px] text-ink">{formatNaira(inv.total)}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatDate(inv.issue_date)}</td>
                  <td className="px-4 py-3.5 text-xs">
                    <span className={due < 0 ? 'text-red-600' : due <= 7 ? 'text-yellow-700' : 'text-ink-3'}>
                      {due < 0 ? `${Math.abs(due)}d overdue` : due === 0 ? 'Due today' : formatDate(inv.due_date)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${statusStyles[inv.status] ?? ''}`}>
                      {inv.status.charAt(0).toUpperCase() + inv.status.slice(1)}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <Link href={`/invoices/${inv.id}`} className="text-xs text-gold hover:underline">View →</Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
