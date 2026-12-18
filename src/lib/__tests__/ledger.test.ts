import { describe, it, expect, beforeEach } from 'vitest'
import {
  balance,
  blank,
  cents,
  days,
  exchange,
  forecast,
  localDay,
  monthAt,
  recurring,
  sample,
  totals,
  valid,
  type Book,
  type Entry,
} from '../book'
import { csv, normalize } from '../labels'
import { localRead, openBook, save } from '../storage'
const day = '2026-07-15'
const e: Entry = {
  id: 'a',
  wallet: 'main',
  date: '2026-06-30',
  name: 'Salary',
  cat: 'salary',
  value: 100000,
  note: '',
}
const rent: Entry = { ...e, id: 'b', date: '2026-07-01', value: -111, cat: 'home', name: 'Rent' }
const rows = [
  e,
  rent,
  { ...rent, id: 'c', date: '2026-07-02', value: -222 },
  { ...rent, id: 'd', wallet: 'usd' },
]
describe('Personal ledger', () => {
  it.each(['0.001', '0', '-12', '1e2', '', 'NaN', '  ', '12345678901.00', '1,200', 'Infinity'])(
    'rejects %s',
    (s) => expect(cents(s)).toBeNull(),
  )
  it('handles Arabic amounts exactly', () => expect(cents(' ١٢٫٣٠ ')).toBe(1230))
  it('accepts a zero opening balance', () => expect(cents('0', true)).toBe(0))
  it('uses local calendar day', () => expect(localDay(new Date(2026, 0, 1, 0, 1))).toBe('2026-01-01'))
  it('rolls year boundaries', () => expect(monthAt('2026-01', -1)).toBe('2025-12'))
  it('uses leap days', () => expect(days('2024-02')).toBe(29))
  it('separates periods and wallets', () => {
    const r = totals(rows, 'main', '2026-07')
    expect(r).toMatchObject({ income: 0, expense: 333, by: { home: 333 }, net: -333 })
    expect(r.rows.map((x) => x.id)).toEqual(['c', 'b'])
    expect(totals(rows, 'main', '2026-06').income).toBe(100000)
  })
  it('compares months and averages over elapsed days', () => {
    const x = forecast(rows, 'main', '2026-07', day)
    expect([x.top, x.daily, x.estimate, x.prev.income]).toEqual(['home', 22, 688, 100000])
  })
  it('generates six rolling months including today or earlier', () => {
    const b = sample(day)
    expect(valid(b)).toBe(true)
    expect(b.entries.every((x) => x.date <= day)).toBe(true)
    expect(new Set(b.entries.map((r) => r.date.slice(0, 7))).size).toBe(6)
  })
  it('balances integer cents', () => expect(balance({ ...blank(), entries: rows }, 'main')).toBe(99667))
  it('repeats once and clamps dates to month end', () => {
    const b = { ...blank(), entries: [{ ...rent, repeat: true, date: '2024-01-31' }] }
    const next = recurring(b, '2024-03-31')
    expect(next.entries.map((x) => x.date)).toEqual(['2024-02-29', '2024-03-31', '2024-01-31'])
    expect(recurring(next, '2024-03-31')).toBe(next)
    expect(recurring({ ...b, skips: ['b@2024-02'] }, '2024-02-29').entries).toHaveLength(1)
  })
  it('records both sides once without changing income or spending', () => {
    const b = sample(day),
      changed = exchange(b, 'main', 'usd', 375, 100, day, 'exchange', 'x')
    expect(balance(changed, 'usd')).toBe(balance(b, 'usd') + 100)
    expect(balance(changed, 'main')).toBe(balance(b, 'main') - 375)
    expect(totals(changed.entries, 'main', '2026-07').net).toBe(totals(b.entries, 'main', '2026-07').net)
    expect(exchange(changed, 'main', 'usd', 375, 100, day, 'exchange', 'x')).toBe(changed)
    expect(valid(changed)).toBe(true)
    expect(valid({ ...changed, entries: changed.entries.slice(1) })).toBe(false)
  })
  it('rejects same-wallet and excess transfers', () => {
    expect(() => exchange(sample(day), 'main', 'main', 10, 10, day, '', 'x')).toThrow()
    expect(() => exchange(sample(day), 'main', 'usd', 1e11, 20, day, '', 'y')).toThrow()
  })
  it('rejects fractional and invalid dates in backups', () => {
    for (const patch of [
      { date: '2026-02-29' },
      { wallet: 'none' },
      { value: 0.1 },
      { cat: 'unsupported' },
      { value: 0 },
    ])
      expect(valid({ ...blank(), entries: [{ ...e, ...patch }] } as Book)).toBe(false)
    expect(valid({ ...blank(), entries: [e, e] })).toBe(false)
  })
  it('normalizes Arabic and neutralizes CSV formulas', () => {
    expect(normalize('أَرْز ٢٥')).toBe('ارز 25')
    const data = csv([{ ...rent, note: '  =HYPERLINK("x")' }], 'SAR', (ar) => ar)
    expect(data).toContain("'  =HYPERLINK")
    expect(data).toContain('1.11')
  })
})
describe('Storage boundaries', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })
  it('isolates personal and sample data', async () => {
    await openBook('demo', '')
    expect(localRead('local').book.entries).toHaveLength(0)
  })
  it('shares overlapping initial loads', async () => {
    const [a, b] = await Promise.all([openBook('demo', ''), openBook('demo', '')])
    expect(a).toEqual(b)
  })
  it('rejects a stale tab and keeps newer entries', async () => {
    const old = localRead('local')
    await save('local', '', old, { ...old.book, entries: [e] })
    await expect(save('local', '', old, blank())).rejects.toThrow('conflict')
    expect(localRead('local').book.entries).toEqual([e])
  })
  it('does not replace a corrupt backup', async () => {
    localStorage.setItem('wafra:book:v1:local', 'bad')
    await expect(openBook('local', '')).rejects.toThrow()
    expect(localStorage.getItem('wafra:book:v1:local')).toBe('bad')
  })
})
