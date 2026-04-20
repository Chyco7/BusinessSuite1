'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { useBusinessStore } from '@/store/businessStore'
import type { Business } from '@/types'

export function useBusiness() {
  const supabase = createClient()
  const { business, setBusiness } = useBusinessStore()
  const qc = useQueryClient()

  const query = useQuery({
    queryKey: ['business'],
    queryFn: async () => {
      const { data, error } = await supabase.from('businesses').select('*').single()
      if (error) throw error
      setBusiness(data as Business)
      return data as Business
    },
    staleTime: 5 * 60 * 1000,
    initialData: business ?? undefined,
  })

  const updateMutation = useMutation({
    mutationFn: async (updates: Partial<Business>) => {
      const { data, error } = await supabase
        .from('businesses').update(updates).eq('id', business!.id).select().single()
      if (error) throw error
      return data as Business
    },
    onSuccess: (data) => {
      setBusiness(data)
      qc.invalidateQueries({ queryKey: ['business'] })
    },
  })

  return {
    business:   query.data ?? business,
    isLoading:  query.isLoading,
    error:      query.error,
    update:     updateMutation.mutate,
    isUpdating: updateMutation.isPending,
  }
}
