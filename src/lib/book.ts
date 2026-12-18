export const categories = ['food', 'home', 'transport', 'shopping', 'bills', 'salary', 'other'] as const
export type Cat = (typeof categories)[number]
export type Wallet = { id: string; name: string; unit: string; start: number }
export type Entry = {
  id: string
  wallet: string
  name: string
  date: string
  cat: Cat
  value: number
  note: string
  repeat?: boolean
  pair?: string
  source?: string
}
export type Target = {
  id: string
  wallet: string
  name: string
  amount: number
  deadline: string
  log: { id: string; date: string; amount: number }[]
}
export type Book = {
  version: 1
  avatar?: string
  skips?: string[]
  owner: string
  primary: string
  wallets: Wallet[]
  entries: Entry[]
  targets: Target[]
  limits: Record<string, number>
  quiet: boolean
}
export function localDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}
export function monthAt(month: string, off: number) {
  const [y, m] = month.split('-').map(Number)
  return localDay(new Date(y, m - 1 + off, 1)).slice(0, 7)
}
export function days(m: string) {
  const [y, k] = m.split('-').map(Number)
  return new Date(y, k, 0).getDate()
}
export const uid = () => crypto.randomUUID()
export function cents(raw: string, zero = false) {
  const v = raw
    .trim()
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace('٫', '.')
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(v)) return null
  const [a, b = ''] = v.split('.')
  const n = Number(a) * 100 + Number(b.padEnd(2, '0'))
  return n || zero ? n : null
}
export function blank(unit = 'SAR'): Book {
  return {
    version: 1,
    owner: '',
    primary: 'main',
    wallets: [{ id: 'main', name: '', unit, start: 0 }],
    entries: [],
    targets: [],
    limits: {},
    quiet: false,
  }
}
export function sample(today = localDay()): Book {
  const b = blank(),
    m = today.slice(0, 7)
  b.wallets[0].start = 730000
  b.wallets.push(
    { id: 'usd', unit: 'USD', name: '', start: 82500 },
    { id: 'aed', unit: 'AED', name: '', start: 352000 },
  )
  const seed: [string, Cat, number, number][] = [
    ['Salary', 'salary', 1250000, 1],
    ['Rent', 'home', -310000, 2],
    ['Careem', 'transport', -4200, 4],
    ['STC', 'bills', -18500, 7],
    ['Noon', 'shopping', -31700, 10],
    ['Carrefour', 'food', -24850, 12],
    ['Barn’s', 'food', -2150, 15],
    ['IKEA', 'home', -37600, 18],
    ['Metro', 'transport', -1400, 20],
    ['SACO', 'shopping', -26800, 23],
    ['Tamimi', 'food', -15500, 26],
  ]
  for (let i = 0; i < 6; i++)
    for (const [name, cat, v, day] of seed) {
      const date =
        monthAt(m, -i) +
        '-' +
        String(i ? day : Math.max(1, Math.ceil((day * Number(today.slice(-2))) / 28))).padStart(2, '0')
      b.entries.push({
        wallet: 'main',
        name,
        cat,
        value: i && v < 0 && cat !== 'home' ? Math.round(v * [1, 1.27, 0.85, 1.45, 0.94, 1.15][i]) : v,
        date,
        note: '',
        id: uid(),
      })
    }
  b.limits = { 'main:food': 60000, 'main:shopping': 90000, 'main:transport': 40000 }
  b.targets = [
    {
      id: uid(),
      wallet: 'main',
      name: '',
      amount: 1500000,
      deadline: monthAt(m, 5) + '-15',
      log: [{ id: uid(), date: today, amount: 915000 }],
    },
  ]
  return b
}
export const balance = (b: Book, id: string) =>
  (b.wallets.find((w) => w.id === id)?.start ?? 0) +
  b.entries.reduce((s, e) => (e.wallet === id ? s + e.value : s), 0)
export function totals(entries: Entry[], id: string, period: string) {
  let income = 0,
    expense = 0
  const by = {} as Partial<Record<Cat, number>>
  const rows = entries
    .filter((e) => e.wallet === id && e.date.startsWith(period))
    .sort((a, b) => b.date.localeCompare(a.date))
  for (const e of rows) {
    if (e.pair) continue
    if (e.value > 0) income += e.value
    else {
      expense -= e.value
      by[e.cat] = (by[e.cat] ?? 0) - e.value
    }
  }
  return { income, expense, by, rows, net: income - expense }
}
export function exchange(
  b: Book,
  from: string,
  to: string,
  n: number,
  received: number,
  day: string,
  note: string,
  key: string,
) {
  if (b.entries.some((e) => e.pair === key)) return b
  const a = b.wallets.find((w) => w.id === from),
    z = b.wallets.find((w) => w.id === to)
  if (
    !a ||
    !z ||
    from === to ||
    n > balance(b, from) ||
    ![n, received].every((x) => Number.isSafeInteger(x) && x > 0 && x < 1e12) ||
    (a.unit === z.unit && n !== received)
  )
    throw Error('invalid transfer')
  const shared = { pair: key, date: day, cat: 'other' as const, note }
  return {
    ...b,
    entries: [
      { ...shared, id: key + '-out', wallet: from, name: z.name || z.unit, value: -n },
      { ...shared, id: key + '-in', wallet: to, name: a.name || a.unit, value: received },
      ...b.entries,
    ],
  }
}
export function recurring(b: Book, today = localDay()) {
  const generated: Entry[] = []
  const ids = new Set([...b.entries.map((r) => r.id), ...(b.skips || [])])
  for (const e of b.entries.filter((x) => x.repeat && !x.source && !x.pair)) {
    for (let m = monthAt(e.date, 1); m <= today.slice(0, 7); m = monthAt(m, 1)) {
      const date = m + '-' + String(Math.min(days(m), Number(e.date.slice(-2)))).padStart(2, '0')
      const id = e.id + '@' + m
      if (generated.length > 10000) throw Error('Too many occurrences')
      if (date <= today && !ids.has(id)) generated.push({ ...e, date, id, repeat: false, source: e.id })
    }
  }
  return generated.length ? { ...b, entries: [...generated, ...b.entries] } : b
}
export function valid(b: Book) {
  if (
    !b ||
    b.version !== 1 ||
    typeof b.owner !== 'string' ||
    !Array.isArray(b.wallets) ||
    !Array.isArray(b.targets) ||
    !Array.isArray(b.entries) ||
    !b.limits ||
    typeof b.limits !== 'object'
  )
    return false
  if (
    typeof b.quiet !== 'boolean' ||
    (b.avatar !== undefined && !['sand', 'green', 'slate'].includes(b.avatar)) ||
    (b.skips !== undefined && (!Array.isArray(b.skips) || !b.skips.every((s) => typeof s === 'string')))
  )
    return false
  const unique = (items: { id: string }[]) =>
    items.every((x) => typeof x.id === 'string' && x.id.length > 0) &&
    items.length === new Set(items.map((x) => x.id)).size
  if (!unique(b.wallets) || !unique(b.entries) || !unique(b.targets) || b.entries.length > 50000) return false
  const pairs = new Map<string, Entry[]>()
  for (const x of b.entries) {
    if (
      !x.value ||
      (x.repeat !== undefined && typeof x.repeat !== 'boolean') ||
      (x.source !== undefined && typeof x.source !== 'string')
    )
      return false
    if (x.pair !== undefined) {
      if (!x.pair || typeof x.pair !== 'string' || x.repeat) return false
      if ((pairs.get(x.pair)?.length || 0) >= 2) return false
      pairs.set(x.pair, [...(pairs.get(x.pair) || []), x])
    }
  }
  for (const pair of pairs.values()) {
    const [a, z] = pair
    if (
      pair.length !== 2 ||
      a.wallet === z.wallet ||
      a.date !== z.date ||
      Math.sign(a.value) === Math.sign(z.value)
    )
      return false
  }
  const wallets = new Set(b.wallets.map((a) => a.id))
  const has = (id: string) => wallets.has(id)
  const num = (n: number) => Number.isSafeInteger(n) && Math.abs(n) < 1e12
  const day = (d: string) =>
    /^20\d\d-\d\d-\d\d$/.test(d) &&
    Number(d.slice(5, 7)) >= 1 &&
    Number(d.slice(5, 7)) <= 12 &&
    Number(d.slice(-2)) > 0 &&
    Number(d.slice(-2)) <= days(d.slice(0, 7))
  return (
    has(b.primary) &&
    b.wallets.every(
      (w) =>
        typeof w.name === 'string' && typeof w.id === 'string' && /^[A-Z]{3}$/.test(w.unit) && num(w.start),
    ) &&
    b.entries.every(
      (e) =>
        has(e.wallet) &&
        typeof e.name === 'string' &&
        typeof e.note === 'string' &&
        typeof e.id === 'string' &&
        categories.includes(e.cat) &&
        num(e.value) &&
        day(e.date),
    ) &&
    b.targets.every(
      (g) =>
        has(g.wallet) &&
        typeof g.name === 'string' &&
        num(g.amount) &&
        g.amount > 0 &&
        day(g.deadline) &&
        Array.isArray(g.log) &&
        unique(g.log) &&
        g.log.every((l) => num(l.amount) && l.amount > 0 && day(l.date)) &&
        g.log.reduce((s, x) => s + x.amount, 0) <= g.amount,
    ) &&
    Object.values(b.limits).every((n) => num(n) && n >= 0)
  )
}
export function forecast(entries: Entry[], wallet: string, month: string, today = localDay()) {
  const now = totals(entries, wallet, month),
    prev = totals(entries, wallet, monthAt(month, -1))
  const elapsed = month === today.slice(0, 7) ? Number(today.slice(-2)) : days(month)
  const top = categories.filter((k) => now.by[k]).sort((a, b) => (now.by[b] || 0) - (now.by[a] || 0))[0]
  return {
    now,
    prev,
    top,
    daily: Math.round(now.expense / elapsed),
    estimate: Math.round((now.expense * days(month)) / elapsed),
  }
}
