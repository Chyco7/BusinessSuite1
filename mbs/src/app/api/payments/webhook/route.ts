import { createAdminClient } from '@/lib/supabase/server'
import { verifyWebhookSignature } from '@/lib/paystack'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Paystack sends raw body — disable Next.js body parsing
export const runtime = 'edge'

export async function POST(request: NextRequest) {
  const body      = await request.text()
  const signature = request.headers.get('x-paystack-signature') ?? ''

  // Verify HMAC-SHA512 signature
  const valid = await verifyWebhookSignature(body, signature)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  const event = JSON.parse(body)
  const supabase = createAdminClient()

  if (event.event === 'charge.success') {
    const { reference, metadata, amount, channel } = event.data

    // Mark invoice as paid
    const { error } = await supabase
      .from('invoices')
      .update({
        status:             'paid',
        paid_at:            new Date().toISOString(),
        payment_method:     channel,
      })
      .eq('paystack_reference', reference)

    if (error) console.error('Failed to update invoice:', error)

    // Log transaction
    if (metadata?.invoice_id) {
      await supabase.from('transactions').insert({
        business_id:      metadata.business_id,
        invoice_id:       metadata.invoice_id,
        type:             'income',
        direction:        'credit',
        amount:           amount / 100, // kobo → naira
        reference,
        gateway:          'paystack',
        description:      `Payment for invoice ${metadata.invoice_number}`,
        transaction_date: new Date().toISOString().split('T')[0],
      })
    }
  }

  return NextResponse.json({ received: true })
}
