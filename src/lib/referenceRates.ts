export const currencies = ['SAR', 'AED', 'KWD', 'QAR', 'BHD', 'OMR']
export const ratesUrl = 'https://api.frankfurter.dev/v2/rates?base=USD&quotes=' + currencies.join(',')
export interface Quote {
  date: string
  quote: string
  rate: number
}

export function parseRates(raw: unknown, now = Date.now()): Quote[] {
  if (!Array.isArray(raw)) return []
  const result: Quote[] = []
  for (const quote of currencies) {
    const row = raw.find((r) => r?.base === 'USD' && r.quote === quote)
    if (
      !row ||
      !Number.isFinite(row.rate) ||
      row.rate <= 0 ||
      typeof row.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(row.date)
    )
      continue
    const stamp = Date.parse(row.date + 'T00:00:00Z')
    if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== row.date) continue
    if (stamp > now || now - stamp > 7 * 86400000) continue
    result.push({ quote, date: row.date, rate: row.rate })
  }
  return result
}
