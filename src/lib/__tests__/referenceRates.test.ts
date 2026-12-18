import { describe, expect, it } from 'vitest'
import { parseRates } from '../referenceRates'
const now = Date.parse('2026-12-14T09:00:00Z')
const row = { base: 'USD', quote: 'AED', date: '2026-12-13', rate: 3.67 }
describe('reference data', () => {
  it('orders supported currencies and deduplicates rows', () => {
    expect(parseRates([row, row, { ...row, quote: 'SAR' }], now).map((x) => x.quote)).toEqual(['SAR', 'AED'])
  })
  it('rejects mismatched bases, stale data and invalid records', () => {
    const invalid = [
      { base: 'EUR' },
      { date: '2026-12-01' },
      { date: '2026-12-15' },
      { rate: -1 },
      { rate: '3.67' },
      { rate: NaN },
      { quote: 'ZZZ' },
    ]
    expect(
      parseRates(
        invalid.map((p) => ({ ...row, ...p })),
        now,
      ),
    ).toEqual([])
    expect(parseRates(null, now)).toEqual([])
  })
})
