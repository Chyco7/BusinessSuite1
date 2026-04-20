import { createClient } from '@/lib/supabase/server'
import { sendBulkTransfer } from '@/lib/flutterwave/bulk'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { payrollRunId } = await request.json()

  const { data: run } = await supabase
    .from('payroll_runs').select('*').eq('id', payrollRunId).single()
  if (!run) return NextResponse.json({ error: 'Payroll run not found' }, { status: 404 })

  const recipients = (run.payroll_lines as any[]).map((line: any) => ({
    account_bank:   line.bank_code,
    account_number: line.account_number,
    amount:         line.net_pay,
    narration:      `${run.period} Salary — ${line.full_name}`,
    reference:      `PAY-${run.id}-${line.staff_id}`,
  }))

  try {
    const result = await sendBulkTransfer(`${run.period} Payroll`, recipients)
    await supabase.from('payroll_runs').update({
      status:               'processing',
      flutterwave_batch_id: result.batchId,
      transfer_status:      'processing',
    }).eq('id', payrollRunId)

    return NextResponse.json({ success: true, batchId: result.batchId })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
