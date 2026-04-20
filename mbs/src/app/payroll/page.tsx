import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatNaira, formatDate } from '@/lib/utils'
import { calculatePAYE } from '@/lib/paye/calculator'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'HR & Payroll' }

export default async function PayrollPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses').select('id').eq('owner_id', user.id).single()

  const { data: staff } = await supabase
    .from('staff').select('*').eq('business_id', business?.id ?? '').order('department,full_name')

  const summary = (staff ?? []).filter(s => s.status === 'active').reduce(
    (a, s) => ({ gross: a.gross + s.gross_salary, paye: a.paye + (s.paye_monthly ?? 0), net: a.net + (s.net_pay ?? 0), count: a.count + 1 }),
    { gross: 0, paye: 0, net: 0, count: 0 }
  )

  return (
    <div className="p-7">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-serif text-[28px] font-light text-ink">HR & Payroll</h1>
          <p className="text-xs text-ink-3 mt-1">{summary.count} active employees · Next payroll due 15th</p>
        </div>
        <div className="flex gap-3">
          <a href="/payroll/run" className="px-4 py-2 text-sm font-medium text-white bg-gold rounded-md hover:opacity-90 transition-opacity">
            Run Payroll →
          </a>
          <button className="px-4 py-2 text-sm text-ink-2 border border-[var(--border-strong)] rounded-md hover:bg-surface-2 transition-colors">
            + Add Staff
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3.5 mb-6">
        {[
          { label: 'Total Headcount', value: String(summary.count) },
          { label: 'Gross Payroll',   value: formatNaira(summary.gross, true) },
          { label: 'Total PAYE',      value: formatNaira(summary.paye, true) },
          { label: 'Net Disbursement',value: formatNaira(summary.net, true), gold: true },
        ].map(s => (
          <div key={s.label} className="bg-surface-2 border border-[var(--border)] rounded-xl p-4">
            <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2">{s.label}</p>
            <p className={`font-serif text-2xl font-light ${s.gold ? 'text-gold' : 'text-ink'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-surface-2 border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)]">
          <h2 className="font-serif text-base font-light text-ink">Staff Directory</h2>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {['Employee', 'Department', 'Role', 'Gross', 'PAYE', 'Pension', 'Net Pay', 'Status'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] tracking-[0.07em] uppercase text-ink-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(staff ?? []).map(emp => {
              const statusCls = emp.status === 'active' ? 'bg-green-100 text-green-800' : emp.status === 'on_leave' ? 'bg-yellow-100 text-yellow-800' : 'bg-surface-3 text-ink-3'
              return (
                <tr key={emp.id} className="border-b border-[var(--border)] last:border-0 hover:bg-surface-3 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center text-xs font-medium text-white flex-shrink-0">
                        {emp.full_name.split(' ').map((n: string) => n[0]).join('').slice(0,2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-ink">{emp.full_name}</p>
                        <p className="text-xs text-ink-3">{emp.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{emp.department ?? '—'}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-2">{emp.role_title ?? '—'}</td>
                  <td className="px-4 py-3.5 font-serif text-sm text-ink">{formatNaira(emp.gross_salary)}</td>
                  <td className="px-4 py-3.5 text-xs text-red-700">{formatNaira(emp.paye_monthly ?? 0)}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatNaira(emp.pension_employee ?? 0)}</td>
                  <td className="px-4 py-3.5 font-serif text-sm text-gold">{formatNaira(emp.net_pay ?? 0)}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${statusCls}`}>
                      {emp.status.replace('_',' ')}
                    </span>
                  </td>
                </tr>
              )
            })}
            {!staff?.length && (
              <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-ink-3">
                No staff yet. Add your first employee to get started.
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
