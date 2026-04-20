import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatNaira, formatDate, daysUntil } from '@/lib/utils'
import { calculatePAYE } from '@/lib/paye/calculator'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'PAYE Compliance' }

export default async function PAYEPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses').select('id').eq('owner_id', user.id).single()

  const [{ data: staff }, { data: filings }] = await Promise.all([
    supabase.from('staff').select('*').eq('business_id', business?.id ?? '').eq('status', 'active').order('full_name'),
    supabase.from('compliance_filings').select('*')
      .eq('business_id', business?.id ?? '').eq('type', 'paye').order('due_date', { ascending: false }).limit(6),
  ])

  const totalPAYE = (staff ?? []).reduce((s, emp) => s + (emp.paye_monthly ?? 0), 0)

  return (
    <div className="p-7">
      <div className="mb-6">
        <h1 className="font-serif text-[28px] font-light text-ink">PAYE Management</h1>
        <p className="text-xs text-ink-3 mt-1">Pay As You Earn — remit to Lagos IRS or your State IRS by the 10th of each month</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3.5 mb-6">
        <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-4">
          <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2">Monthly PAYE Due</p>
          <p className="font-serif text-2xl text-ink">{formatNaira(totalPAYE)}</p>
          <p className="text-xs text-ink-3 mt-1">Across {staff?.length ?? 0} active staff</p>
        </div>
        <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-4">
          <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2">Next Remittance</p>
          <p className="font-serif text-2xl text-ink">10th of month</p>
          <p className="text-xs text-ink-3 mt-1">Lagos Internal Revenue Service</p>
        </div>
        <div className="bg-surface-2 border border-[var(--border)] rounded-xl p-4">
          <p className="text-[10px] tracking-[0.1em] uppercase text-ink-3 mb-2">Late Penalty</p>
          <p className="font-serif text-2xl text-red-700">₦500K+</p>
          <p className="text-xs text-ink-3 mt-1">Per year if not filed</p>
        </div>
      </div>

      {/* PAYE breakdown table */}
      <div className="bg-surface-2 border border-[var(--border)] rounded-xl overflow-hidden mb-5">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-serif text-base font-light text-ink">Staff PAYE Breakdown</h2>
          <span className="text-xs text-ink-3">Finance Act 2024 · 7 tax bands</span>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {['Employee', 'Gross Salary', 'Basic', 'CRA', 'Taxable', 'PAYE', 'Pension', 'Net Pay'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] tracking-[0.07em] uppercase text-ink-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(staff ?? []).map(emp => {
              const p = calculatePAYE(emp.gross_salary)
              return (
                <tr key={emp.id} className="border-b border-[var(--border)] last:border-0 hover:bg-surface-3 transition-colors">
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-medium text-ink">{emp.full_name}</p>
                    <p className="text-xs text-ink-3">{emp.role_title}</p>
                  </td>
                  <td className="px-4 py-3.5 font-serif text-sm text-ink">{formatNaira(p.grossSalary)}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatNaira(p.basicSalary)}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatNaira(p.cra / 12)}/mo</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatNaira(p.taxableIncome / 12)}/mo</td>
                  <td className="px-4 py-3.5 font-medium text-sm text-red-700">{formatNaira(p.payeMonthly)}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatNaira(p.pensionEmployee)}</td>
                  <td className="px-4 py-3.5 font-serif text-sm text-gold">{formatNaira(p.netPay)}</td>
                </tr>
              )
            })}
            {!staff?.length && (
              <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-ink-3">
                No active staff. <a href="/payroll" className="text-gold hover:underline">Add staff →</a>
              </td></tr>
            )}
          </tbody>
          {(staff?.length ?? 0) > 0 && (
            <tfoot>
              <tr className="bg-surface-3 font-medium">
                <td className="px-4 py-3 text-sm text-ink" colSpan={5}>Total</td>
                <td className="px-4 py-3 font-serif text-sm text-red-700">{formatNaira(totalPAYE)}</td>
                <td className="px-4 py-3 font-serif text-sm text-ink-2">
                  {formatNaira((staff ?? []).reduce((s, e) => s + (e.pension_employee ?? 0), 0))}
                </td>
                <td className="px-4 py-3 font-serif text-sm text-gold">
                  {formatNaira((staff ?? []).reduce((s, e) => s + (e.net_pay ?? 0), 0))}
                </td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Filing history */}
      <div className="bg-surface-2 border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between">
          <h2 className="font-serif text-base font-light text-ink">Filing History</h2>
          <a href="#" className="text-xs font-medium text-white bg-gold px-3 py-1.5 rounded-md hover:opacity-90 transition-opacity">
            + File PAYE
          </a>
        </div>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)]">
              {['Period', 'Due Date', 'Amount', 'Status', 'Reference', 'Filed'].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] tracking-[0.07em] uppercase text-ink-3 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(filings ?? []).map(f => {
              const statusCls = f.status === 'filed' ? 'bg-green-100 text-green-800' : f.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
              return (
                <tr key={f.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3.5 text-sm text-ink font-medium">{f.period}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{formatDate(f.due_date)}</td>
                  <td className="px-4 py-3.5 font-serif text-sm text-ink">{f.amount_due ? formatNaira(f.amount_due) : '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium ${statusCls}`}>
                      {f.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-ink-3 font-mono">{f.reference ?? '—'}</td>
                  <td className="px-4 py-3.5 text-xs text-ink-3">{f.filed_at ? formatDate(f.filed_at) : '—'}</td>
                </tr>
              )
            })}
            {!filings?.length && (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-sm text-ink-3">No filings recorded yet</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
