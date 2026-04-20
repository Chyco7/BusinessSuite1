import { describe, it, expect } from 'vitest'
import { calculateVAT } from './calculator'

describe('calculateVAT — 7.5%', () => {
  it('₦100,000 subtotal → ₦7,500 VAT', () => {
    const r = calculateVAT(100_000)
    expect(r.vatAmount).toBe(7_500)
    expect(r.total).toBe(107_500)
    expect(r.vatRate).toBe(0.075)
  })

  it('zero subtotal → zero VAT', () => {
    const r = calculateVAT(0)
    expect(r.vatAmount).toBe(0)
    expect(r.total).toBe(0)
  })

  it('custom rate applies correctly', () => {
    const r = calculateVAT(100_000, 0)
    expect(r.vatAmount).toBe(0)
    expect(r.total).toBe(100_000)
  })
})
