import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/dashboard/Sidebar'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: business } = await supabase
    .from('businesses').select('*').eq('owner_id', user.id).single()
  if (!business) redirect('/onboarding')

  return (
    <div className="flex h-screen overflow-hidden bg-surface">
      <Sidebar business={business} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
