const BASE = 'https://api.flutterwave.com/v3'
const hdrs = () => ({
  Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`,
  'Content-Type': 'application/json',
})

export interface BulkRecipient {
  account_bank: string; account_number: string
  amount: number; narration: string; reference: string; currency?: string
}

export async function sendBulkTransfer(title: string, recipients: BulkRecipient[]) {
  if (recipients.length > 5000) throw new Error('Max 5,000 recipients per batch')
  const res = await fetch(`${BASE}/bulk-transfers`, {
    method: 'POST', headers: hdrs(),
    body: JSON.stringify({ title, bulk_data: recipients.map(r => ({ ...r, currency: r.currency ?? 'NGN' })) }),
  })
  if (!res.ok) { const e = await res.json(); throw new Error(e.message) }
  const { data } = await res.json()
  return { batchId: data.id, status: data.status }
}

export function verifyWebhookSignature(sig: string): boolean {
  return sig === process.env.FLUTTERWAVE_SECRET_HASH
}

export const BANK_CODES: Record<string, string> = {
  'Access Bank': '044', 'First Bank': '011', 'GTBank': '058',
  'UBA': '033', 'Union Bank': '032', 'Zenith Bank': '057',
  'Stanbic IBTC': '221', 'Fidelity Bank': '070', 'Wema Bank': '035',
  'Sterling Bank': '232', 'Polaris Bank': '076', 'Ecobank': '050',
  'Kuda Bank': '090267', 'OPay': '100004', 'PalmPay': '100033',
}
