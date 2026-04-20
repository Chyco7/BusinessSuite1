export const VAT_RATE = 0.075  // 7.5% Finance Act 2020

export interface VATResult {
  subtotal: number; vatAmount: number; total: number; vatRate: number
}

export function calculateVAT(subtotal: number, rate = VAT_RATE): VATResult {
  const vatAmount = Math.round(subtotal * rate * 100) / 100
  return {
    subtotal:  Math.round(subtotal * 100) / 100,
    vatAmount,
    total:     Math.round((subtotal + vatAmount) * 100) / 100,
    vatRate:   rate,
  }
}
