import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { KpiCard } from '@/components/ui/KpiCard'
import { formatNaira } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses').select('*').eq('owner_id', user.id).single()

  const [{ data: invoices }, { data: staff }, { data: filings }] = await Promise.all([
    supabase.from('invoices').select('status,total').eq('business_id', business?.id ?? ''),
    supabase.from('staff').select('id').eq('business_id', business?.id ?? '').eq('status', 'active'),
    supabase.from('compliance_filings').select('status').eq('business_id', business?.id ?? '').in('status', ['due', 'overdue']),
  ])

  const revenue  = invoices?.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0) ?? 0
  const pending  = invoices?.filter(i => i.status === 'sent').reduce((s, i) => s + i.total, 0) ?? 0
  const overdue  = filings?.filter(f => f.status === 'overdue').length ?? 0

  return (
    <div className="p-7">
      {/* Header */}
      <div className="mb-6">
        <h1 className="font-serif text-[28px] font-light text-ink">
          Good morning, {business?.name?.split(' ')[0]} ✦
        </h1>
        <p className="text-[12px] text-ink-3 mt-1">
          {new Date().toLocaleDateString('en-NG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-4 gap-3.5 mb-6">
        <KpiCard label="Total Revenue" value={formatNaira(revenue, true)} delta="+12.4% vs last month" deltaUp />
        <KpiCard label="Outstanding" value={formatNaira(pending, true)} delta={`${invoices?.filter(i=>i.status==='sent').length ?? 0} invoices pending`} />
        <KpiCard label="Active Staff" value={String(staff?.length ?? 0)} delta="Payroll due 15th" deltaUp />
        <KpiCard label="Investor Score" value={`${business?.investor_score ?? 0}/100`} accent deltaUp delta="High potential" />
      </div>

      {/* Compliance alerts */}
      {overdue > 0 && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-red-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800">{overdue} compliance filing{overdue > 1 ? 's' : ''} overdue</p>
            <p className="text-xs text-red-600 mt-0.5">File immediately to avoid FIRS penalties</p>
          </div>
          <a href="/compliance/paye" className="text-xs font-medium text-red-700 border border-red-300 px-3 py-1.5 rounded-md hover:bg-red-100 transition-colors">
            File Now →
          </a>
        </div>
      )}

      {/* Quick actions grid */}
      <div className="grid grid-cols-4 gap-3.5">
        {[
          { label: 'New Invoice',    icon: '📋', href: '/invoices/new' },
          { label: 'Run Payroll',    icon: '💼', href: '/payroll/run'  },
          { label: 'File VAT',       icon: '✅', href: '/compliance/vat' },
          { label: 'AI Brand Kit',   icon: '✦', href: '/branding'     },
        ].map(a => (
          <a key={a.href} href={a.href} className="bg-surface-2 border border-[var(--border)] rounded-xl p-4 hover:border-[var(--border-strong)] transition-colors flex flex-col items-center gap-2 text-center">
            <span className="text-2xl">{a.icon}</span>
            <span className="text-xs font-medium text-ink-2">{a.label}</span>
          </a>
        ))}
      </div>
    </div>
  )
}
