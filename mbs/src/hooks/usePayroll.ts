'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Staff } from '@/types'

export function useStaff(status: 'active' | 'on_leave' | 'terminated' = 'active') {
  const supabase = createClient()
  return useQuery({
    queryKey: ['staff', status],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff').select('*').eq('status', status).order('full_name')
      if (error) throw error
      return (data ?? []) as Staff[]
    },
    staleTime: 5 * 60_000,
  })
}

export function usePayrollSummary() {
  const supabase = createClient()
  return useQuery({
    queryKey: ['payroll-summary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('staff')
        .select('gross_salary,paye_monthly,pension_employee,pension_employer,nhf_monthly,net_pay')
        .eq('status', 'active')
      if (error) throw error
      return (data ?? []).reduce(
        (acc, s) => ({
          totalGross:     acc.totalGross     + (s.gross_salary     ?? 0),
          totalPAYE:      acc.totalPAYE      + (s.paye_monthly     ?? 0),
          totalPensionEE: acc.totalPensionEE + (s.pension_employee ?? 0),
          totalPensionER: acc.totalPensionER + (s.pension_employer ?? 0),
          totalNHF:       acc.totalNHF       + (s.nhf_monthly      ?? 0),
          totalNet:       acc.totalNet       + (s.net_pay          ?? 0),
          headcount:      acc.headcount + 1,
        }),
        { totalGross: 0, totalPAYE: 0, totalPensionEE: 0, totalPensionER: 0, totalNHF: 0, totalNet: 0, headcount: 0 }
      )
    },
    staleTime: 5 * 60_000,
  })
}

export function useRunPayroll() {
  const supabase = createClient()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ period, periodStart, periodEnd }: { period: string; periodStart: string; periodEnd: string }) => {
      const { data: staff } = await supabase.from('staff').select('*').eq('status', 'active')
      if (!staff?.length) throw new Error('No active staff found')

      const lines = staff.map(s => ({
        staff_id: s.id, full_name: s.full_name,
        account_number: s.account_number, bank_code: s.bank_code,
        gross_salary: s.gross_salary, paye: s.paye_monthly,
        pension_ee: s.pension_employee, nhf: s.nhf_monthly,
        net_pay: s.net_pay, status: 'pending',
      }))

      const totals = lines.reduce((a, l) => ({
        gross: a.gross + (l.gross_salary ?? 0), paye: a.paye + (l.paye ?? 0),
        net: a.net + (l.net_pay ?? 0),
      }), { gross: 0, paye: 0, net: 0 })

      const { data: run, error } = await supabase.from('payroll_runs').insert({
        period, period_start: periodStart, period_end: periodEnd,
        status: 'approved', staff_count: staff.length,
        total_gross: totals.gross, total_paye: totals.paye, total_net: totals.net,
        payroll_lines: lines,
      }).select().single()

      if (error) throw error

      const res = await fetch('/api/payroll/disburse', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payrollRunId: run.id }),
      })
      if (!res.ok) throw new Error('Disbursement failed')
      return run
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll-runs'] })
      toast.success('Payroll run initiated successfully')
    },
    onError: (e) => toast.error(e.message),
  })
}

export function usePayrollRuns() {
  const supabase = createClient()
  return useQuery({
    queryKey: ['payroll-runs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payroll_runs').select('*').order('created_at', { ascending: false }).limit(12)
      if (error) throw error
      return data ?? []
    },
  })
}
