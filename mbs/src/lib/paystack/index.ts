const BASE = 'https://api.paystack.co'
const hdrs = () => ({
  Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
  'Content-Type': 'application/json',
})

export async function initializePayment(params: {
  email: string; amount: number; reference: string
  callbackUrl?: string; metadata?: Record<string, unknown>
}) {
  const res = await fetch(`${BASE}/transaction/initialize`, {
    method: 'POST', headers: hdrs(),
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amount * 100), // naira → kobo
      reference: params.reference,
      callback_url: params.callbackUrl ?? `${process.env.NEXT_PUBLIC_APP_URL}/payment/verify`,
      channels: ['card', 'bank', 'ussd', 'qr', 'bank_transfer'],
      metadata: params.metadata ?? {},
    }),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.message) }
  const { data } = await res.json()
  return { authorizationUrl: data.authorization_url, accessCode: data.access_code, reference: data.reference }
}

export async function verifyTransaction(reference: string) {
  const res = await fetch(`${BASE}/transaction/verify/${reference}`, { headers: hdrs() })
  if (!res.ok) throw new Error('Paystack verification failed')
  const { data } = await res.json()
  return data.status === 'success' ? data : null
}

export function generateReference(invoiceNumber: string): string {
  return `MBS-${invoiceNumber}-${Date.now().toString(36).toUpperCase()}`
}

export async function verifyWebhookSignature(body: string, signature: string): Promise<boolean> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(process.env.PAYSTACK_SECRET_KEY!),
    { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(body))
  const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2,'0')).join('')
  return hex === signature
}
