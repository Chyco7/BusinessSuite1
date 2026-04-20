import { describe, it, expect } from 'vitest'
import { calculatePAYE } from './calculator'

describe('calculatePAYE — Finance Act 2024', () => {
  it('zero salary produces zero PAYE', () => {
    const r = calculatePAYE(0)
    expect(r.payeMonthly).toBe(0)
    expect(r.netPay).toBe(0)
  })

  it('₦100k gross: low earner correctly in first band only', () => {
    const r = calculatePAYE(100_000)
    expect(r.grossSalary).toBe(100_000)
    expect(r.payeMonthly).toBeGreaterThan(0)
    expect(r.effectiveRate).toBeLessThan(10)
    expect(r.netPay).toBeLessThan(100_000)
    expect(r.netPay).toBeGreaterThan(80_000)
  })

  it('₦350k gross (Lead Dev): PAYE and deductions match Finance Act', () => {
    const r = calculatePAYE(350_000)
    expect(r.grossSalary).toBe(350_000)
    expect(r.basicSalary).toBe(210_000)     // 60%
    expect(r.housing).toBe(70_000)           // 20%
    expect(r.transport).toBe(70_000)         // 20%
    expect(r.pensionEmployee).toBeCloseTo(28_000, 0)  // 8%
    expect(r.payeMonthly).toBeGreaterThan(0)
    expect(r.netPay).toBeGreaterThan(280_000)
    expect(r.netPay).toBeLessThan(350_000)
  })

  it('₦420k gross (CFO): higher salary → higher effective rate', () => {
    const cfo = calculatePAYE(420_000)
    const dev = calculatePAYE(350_000)
    expect(cfo.effectiveRate).toBeGreaterThan(dev.effectiveRate)
    expect(cfo.payeMonthly).toBeGreaterThan(dev.payeMonthly)
  })

  it('net pay is always less than gross', () => {
    [50_000, 150_000, 350_000, 1_000_000, 5_000_000].forEach(g => {
      const r = calculatePAYE(g)
      expect(r.netPay).toBeLessThan(r.grossSalary)
    })
  })

  it('components add up correctly', () => {
    const r = calculatePAYE(350_000)
    const reconstructed = r.netPay + r.payeMonthly + r.pensionEmployee + r.nhf
    expect(reconstructed).toBeCloseTo(r.grossSalary, 0)
  })
})
