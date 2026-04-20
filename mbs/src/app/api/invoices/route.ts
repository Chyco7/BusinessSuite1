import { createClient, createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { calculateVAT } from '@/lib/vat/calculator'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const status   = searchParams.get('status')
  const clientId = searchParams.get('client_id')
  const page     = parseInt(searchParams.get('page') ?? '0')
  const limit    = 20

  let q = supabase
    .from('invoices')
    .select('*, client:contacts(id,full_name,email,company_name)', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(page * limit, (page + 1) * limit - 1)

  if (status)   q = q.eq('status', status)
  if (clientId) q = q.eq('client_id', clientId)

  const { data, error, count } = await q
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ data, count, page })
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const { lineItems, clientId, dueDate, includeVAT = true, notes } = body

  const subtotal = lineItems.reduce((sum: number, item: any) => sum + item.qty * item.unit_price, 0)
  const { vatAmount, total } = calculateVAT(subtotal, includeVAT ? 0.075 : 0)

  const { data: business } = await supabase.from('businesses').select('id').eq('owner_id', user.id).single()
  if (!business) return NextResponse.json({ error: 'Business not found' }, { status: 404 })

  // Generate invoice number
  const { count } = await supabase.from('invoices').select('id', { count: 'exact' }).eq('business_id', business.id)
  const invoiceNumber = `INV-${String((count ?? 0) + 1).padStart(4, '0')}`

  const { data: invoice, error } = await supabase.from('invoices').insert({
    business_id: business.id, client_id: clientId,
    invoice_number: invoiceNumber, line_items: lineItems,
    subtotal, vat_amount: vatAmount, total, due_date: dueDate,
    issue_date: new Date().toISOString().split('T')[0], notes, status: 'draft',
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ invoice }, { status: 201 })
}
