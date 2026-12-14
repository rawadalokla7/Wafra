import type { Transaction } from '../types'

export type Flow = 'all' | 'in' | 'out'
const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0640]/g, '').replace(/[إأآ]/g,'ا')
  .replace(/[٠-٩]/g,d=> String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim()

export function filterStatement(rows: Transaction[], term: string, flow: Flow) {
  const keyword = normalize(term)
  return rows.filter(r => (flow === 'all' || flow === r.direction)
    && normalize([r.name,r.category,r.date,r.amount].join(' ')).includes(keyword))
}

export function statementCsv(rows: Transaction[]) {
  const escape = (raw: string) => {
    const value = /^[\s\u200e\u200f]*[=+\-@]/.test(raw) ? "'" + raw : raw
    return '"' + value.replaceAll('"','""') + '"'
  }
  return '\ufeffDate,Name,Category,Direction,Amount\r\n' + rows
    .map(r => [r.date,r.name,r.category,r.direction,String(r.amount)].map(escape).join(',')).join('\r\n')
}
