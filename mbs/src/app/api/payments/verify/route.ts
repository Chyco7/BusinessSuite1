import { createClient } from '@/lib/supabase/server'
import { verifyTransaction } from '@/lib/paystack'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const { reference } = await request.json()
  if (!reference) return NextResponse.json({ error: 'Reference required' }, { status: 400 })

  const data = await verifyTransaction(reference)
  if (!data) return NextResponse.json({ verified: false })

  // Update invoice if not already done by webhook
  const supabase = await createClient()
  const { data: invoice } = await supabase
    .from('invoices').select('id,status').eq('paystack_reference', reference).single()

  if (invoice && invoice.status !== 'paid') {
    await supabase.from('invoices')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', invoice.id)
  }

  return NextResponse.json({ verified: true, data })
}
