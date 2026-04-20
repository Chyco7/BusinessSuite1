import { generateBrandKit } from '@/lib/claude/branding'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const brief = await request.json()

  try {
    const brandKit = await generateBrandKit(brief)

    // Save brand kit to business profile
    await supabase.from('businesses').update({ brand_kit: brandKit })
      .eq('owner_id', user.id)

    return NextResponse.json({ brandKit })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
