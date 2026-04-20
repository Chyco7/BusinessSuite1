import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Business } from '@/types'

interface BusinessStore {
  business: Business | null
  setBusiness: (b: Business | null) => void
  clearBusiness: () => void
}

export const useBusinessStore = create<BusinessStore>()(
  persist(
    (set) => ({
      business:      null,
      setBusiness:   (business) => set({ business }),
      clearBusiness: () => set({ business: null }),
    }),
    { name: 'mbs-business' }
  )
)
