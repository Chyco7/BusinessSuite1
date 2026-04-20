'use client'
import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import type { Invoice, InvoiceStatus } from '@/types'

export type InvoiceFilter = {
  status?: InvoiceStatus; clientId?: string; from?: string; to?: string; search?: string
}

const PAGE = 20

export function useInvoices(filters: InvoiceFilter = {}) {
  const supabase = createClient()
  return useInfiniteQuery({
    queryKey: ['invoices', filters],
    initialPageParam: 0,
    queryFn: async ({ pageParam = 0 }) => {
      let q = supabase
        .from('invoices')
        .select('*, client:contacts(id,full_name,email,company_name)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(pageParam * PAGE, (pageParam + 1) * PAGE - 1)
      if (filters.status)   q = q.eq('status', filters.status)
      if (filters.clientId) q = q.eq('client_id', filters.clientId)
      if (filters.from)     q = q.gte('issue_date', filters.from)
      if (filters.to)       q = q.lte('issue_date', filters.to)
      if (filters.search)   q = q.ilike('invoice_number', `%${filters.search}%`)
      const { data, error, count } = await q
      if (error) throw error
      return { data: (data ?? []) as Invoice[], count: count ?? 0, page: pageParam }
    },
    getNextPageParam: (last) => last.data.length === PAGE ? last.page + 1 : undefined,
    staleTime: 60_000,
  })
}

export function useInvoice(id: string) {
  const supabase = createClient()
  return useQuery({
    queryKey: ['invoice', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('invoices').select('*, client:contacts(*)').eq('id', id).single()
      if (error) throw error
      return data as Invoice
    },
    enabled: !!id,
  })
}

export function useCreateInvoice() {
  const supabase = createClient()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (payload: Partial<Invoice>) => {
      const { data, error } = await supabase.from('invoices').insert(payload).select().single()
      if (error) throw error
      return data as Invoice
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['invoices'] })
      qc.invalidateQueries({ queryKey: ['invoice-stats'] })
      toast.success('Invoice created')
    },
    onError: (e) => toast.error(e.message),
  })
}

export function useUpdateInvoice() {
  const supabase = createClient()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<Invoice> }) => {
      const { data, error } = await supabase.from('invoices').update(updates).eq('id', id).select().single()
      if (error) throw error
      return data as Invoice
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['invoice', data.id] })
      qc.invalidateQueries({ queryKey: ['invoices'] })
    },
  })
}

export function useInvoiceStats() {
  const supabase = createClient()
  return useQuery({
    queryKey: ['invoice-stats'],
    queryFn: async () => {
      const { data, error } = await supabase.from('invoices').select('status,total')
      if (error) throw error
      return (data ?? []).reduce(
        (acc, inv) => ({
          totalInvoiced: acc.totalInvoiced + inv.total,
          totalPaid:     acc.totalPaid    + (inv.status === 'paid'    ? inv.total : 0),
          totalPending:  acc.totalPending + (inv.status === 'sent'    ? inv.total : 0),
          totalOverdue:  acc.totalOverdue + (inv.status === 'overdue' ? inv.total : 0),
          countPaid:     acc.countPaid    + (inv.status === 'paid'    ? 1 : 0),
          countOverdue:  acc.countOverdue + (inv.status === 'overdue' ? 1 : 0),
        }),
        { totalInvoiced: 0, totalPaid: 0, totalPending: 0, totalOverdue: 0, countPaid: 0, countOverdue: 0 }
      )
    },
    staleTime: 5 * 60_000,
  })
}
