/**
 * Nigerian PAYE Calculator — Finance Act 2024
 * Official FIRS tax bands
 */
export interface PAYEResult {
  grossSalary:     number
  basicSalary:     number
  housing:         number
  transport:       number
  pensionEmployee: number  // 8%
  pensionEmployer: number  // 10%
  nhf:             number  // 2.5%
  cra:             number  // Consolidated Relief Allowance
  taxableIncome:   number
  payeAnnual:      number
  payeMonthly:     number
  netPay:          number
  effectiveRate:   number
}

const TAX_BANDS = [
  { limit: 300_000,   rate: 0.07 },
  { limit: 300_000,   rate: 0.11 },
  { limit: 500_000,   rate: 0.15 },
  { limit: 500_000,   rate: 0.19 },
  { limit: 1_600_000, rate: 0.21 },
  { limit: Infinity,  rate: 0.24 },
] as const

export function calculatePAYE(monthlyGross: number): PAYEResult {
  const annual       = monthlyGross * 12
  const pensionEE    = annual * 0.08
  const pensionER    = annual * 0.10
  const nhfAnnual    = annual * 0.025
  const cra          = Math.max(200_000, annual * 0.01) + annual * 0.20
  const taxable      = Math.max(0, annual - pensionEE - nhfAnnual - cra)

  let payeAnnual = 0
  let remaining  = taxable
  for (const band of TAX_BANDS) {
    const chunk = Math.min(remaining, band.limit)
    payeAnnual += chunk * band.rate
    remaining  -= chunk
    if (remaining <= 0) break
  }

  return {
    grossSalary:     r(monthlyGross),
    basicSalary:     r(monthlyGross * 0.60),
    housing:         r(monthlyGross * 0.20),
    transport:       r(monthlyGross * 0.20),
    pensionEmployee: r(pensionEE / 12),
    pensionEmployer: r(pensionER / 12),
    nhf:             r(nhfAnnual / 12),
    cra:             r(cra),
    taxableIncome:   r(taxable),
    payeAnnual:      r(payeAnnual),
    payeMonthly:     r(payeAnnual / 12),
    netPay:          r((annual - payeAnnual - pensionEE - nhfAnnual) / 12),
    effectiveRate:   r((payeAnnual / annual) * 100),
  }
}

function r(n: number) { return Math.round(n * 100) / 100 }

export function formatNaira(amount: number, compact = false): string {
  if (compact && amount >= 1_000_000) return `₦${(amount / 1_000_000).toFixed(1)}M`
  if (compact && amount >= 1_000)     return `₦${(amount / 1_000).toFixed(0)}K`
  return new Intl.NumberFormat('en-NG', {
    style: 'currency', currency: 'NGN',
    minimumFractionDigits: 0, maximumFractionDigits: 0,
  }).format(amount)
}
