import { type Cat, type Entry, categories } from './book'
export type Copy = (ar: string, en: string) => string
export function catLabel(k: Cat, l: Copy) {
  return [
    l('الطعام', 'Food'),
    l('السكن', 'Home'),
    l('المواصلات', 'Transport'),
    l('التسوّق', 'Shopping'),
    l('الفواتير', 'Bills'),
    l('الراتب', 'Salary'),
    l('أخرى', 'Other'),
  ][categories.indexOf(k)]
}
export function entryName(e: Entry, l: Copy) {
  return (
    (e.pair ? l('نقل داخلي · ', 'Transfer · ') : '') +
    (e.name === 'Salary' ? l('الراتب', 'Salary') : e.name === 'Rent' ? l('الإيجار', 'Rent') : e.name)
  )
}
export function money(n: number, unit = '') {
  return (
    (n / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
    (unit ? ' ' + unit : '')
  )
}
export function download(name: string, data: string, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export function csv(rows: Entry[], unit: string, l: Copy) {
  function quote(raw: string) {
    return '"' + (/^[\s\u200e\u200f]*[=+@-]/.test(raw) ? "'" : '') + raw.replaceAll('"', '""') + '"'
  }
  return (
    '\ufeffDate,Reference,Name,Category,Direction,Amount,Currency,Note\r\n' +
    rows
      .map((e) =>
        [
          e.date,
          e.pair || e.id,
          entryName(e, l),
          catLabel(e.cat, l),
          e.value < 0 ? 'out' : 'in',
          (Math.abs(e.value) / 100).toFixed(2),
          unit,
          e.note,
        ]
          .map(quote)
          .join(','),
      )
      .join('\r\n')
  )
}
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[\u064b-\u065f\u0640]/g, '')
    .replace(/[إأآ]/g, 'ا')
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .trim()
export const units = ['SAR', 'USD', 'AED', 'EUR', 'SYP', 'EGP', 'QAR', 'GBP', 'TRY', 'CAD', 'AUD', 'MAD']
