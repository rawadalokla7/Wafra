import { categories, localDay, totals, type Book, type Wallet } from './book'
export function digest(book: Book, w: Wallet, m: string, today = localDay()) {
  const { income, expense, by } = totals(book.entries, w.id, m)
  const start = new Date(today + 'T12:00:00')
  start.setDate(start.getDate() - 6)
  const relevant = book.entries.filter((x) => x.wallet === w.id && x.value < 0 && !x.pair)
  return {
    format: 'wafra-summary-v1',
    mode: 'demo',
    month: m,
    unit: w.unit,
    income,
    expense,
    week: relevant
      .filter((x) => x.date >= localDay(start) && x.date <= today)
      .reduce((s, x) => s - x.value, 0),
    recurring: relevant.filter((x) => x.repeat).reduce((s, x) => s - x.value, 0),
    budgets: categories.map((category) => ({
      category,
      cap: book.limits[w.id + ':' + category] || 0,
      used: by[category] || 0,
    })),
    goals: book.targets
      .filter((g) => g.wallet === w.id)
      .map((g) => ({ saved: g.log.reduce((s, x) => s + x.amount, 0), goal: g.amount })),
  }
}
