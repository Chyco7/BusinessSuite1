'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { ComplianceFiling, FilingStatus } from '@/types'

export function useComplianceFilings(status?: FilingStatus) {
  const supabase = createClient()
  return useQuery({
    queryKey: ['compliance', status],
    queryFn: async () => {
      let q = supabase.from('compliance_filings').select('*').order('due_date')
      if (status) q = q.eq('status', status)
      const { data, error } = await q
      if (error) throw error
      return (data ?? []) as ComplianceFiling[]
    },
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  })
}

export function useComplianceCalendar() {
  const supabase = createClient()
  return useQuery({
    queryKey: ['compliance-calendar'],
    queryFn: async () => {
      const today = new Date().toISOString().split('T')[0]
      const in90  = new Date(Date.now() + 90 * 86_400_000).toISOString().split('T')[0]
      const { data, error } = await supabase
        .from('compliance_filings').select('*')
        .gte('due_date', today).lte('due_date', in90)
        .in('status', ['due', 'overdue']).order('due_date')
      if (error) throw error
      return (data ?? []) as ComplianceFiling[]
    },
    refetchInterval: 5 * 60_000,
  })
}

export function useMarkFiled() {
  const supabase = createClient()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reference, amountPaid }: { id: string; reference?: string; amountPaid?: number }) => {
      const { data, error } = await supabase.from('compliance_filings')
        .update({ status: 'filed', filed_at: new Date().toISOString(), reference, amount_paid: amountPaid })
        .eq('id', id).select().single()
      if (error) throw error
      return data as ComplianceFiling
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['compliance'] })
      qc.invalidateQueries({ queryKey: ['compliance-calendar'] })
      qc.invalidateQueries({ queryKey: ['business'] })
      toast.success('Filing marked as complete')
    },
    onError: (e) => toast.error(e.message),
  })
}

export function useComplianceScore() {
  const supabase = createClient()
  return useQuery({
    queryKey: ['compliance-score'],
    queryFn: async () => {
      const cutoff = new Date(Date.now() - 365 * 86_400_000).toISOString()
      const { data, error } = await supabase
        .from('compliance_filings').select('type,status,due_date,amount_due,period')
        .gte('due_date', cutoff)
      if (error) throw error
      const filings   = data ?? []
      const total     = filings.length
      const filed     = filings.filter(f => f.status === 'filed').length
      const overdue   = filings.filter(f => f.status === 'overdue')
      const dueSoon   = filings.filter(f => {
        const days = (new Date(f.due_date).getTime() - Date.now()) / 86_400_000
        return f.status === 'due' && days <= 7
      })
      const score = total === 0 ? 50 : Math.max(0, Math.round((filed / total) * 100) - overdue.length * 10)
      return { score: Math.min(100, score), total, filed, overdue: overdue.length, overdueFilings: overdue, dueSoon }
    },
    staleTime: 2 * 60_000,
  })
}
