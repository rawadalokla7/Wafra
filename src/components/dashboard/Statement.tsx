import { useState } from 'react'
import type { Transaction } from '../../types'
import { filterStatement, statementCsv, type Flow } from '../../lib/statement'
import { TransactionsList } from './TransactionsList'

export function Statement({ rows, ar, demo }: {rows: Transaction[]; ar: boolean; demo: boolean}) {
  const [query, setQuery] = useState('')
  const [flow, setFlow] = useState<Flow>('all')
  const matches = filterStatement(rows,query,flow)
  function download() {
    const href = URL.createObjectURL(new Blob([statementCsv(matches)], {type:'text/csv;charset=utf-8'}))
    const link = document.createElement('a')
    link.href = href
    link.download = demo ? 'wafra-demo.csv' : 'wafra-transactions.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(href), 1500)
  }
  const hint = ar ? 'بحث بالاسم أو المبلغ أو التاريخ' : 'Search by name, amount or date'
  return <>
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <input className="min-w-0 grow rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-3" type="search" aria-label={hint} placeholder={hint} value={query} onChange={(e)=>setQuery(e.target.value)} />
      <select aria-label={ar?'نوع الحركة':'Direction'} className="rounded-xl border border-[var(--border)] bg-[var(--bg-secondary)] p-3" value={flow} onChange={e=>setFlow(e.target.value as Flow)}>
        <option value="all">{ar?'كل الحركات':'All transactions'}</option>
        <option value="in">{ar?'الوارد':'Incoming'}</option>
        <option value="out">{ar?'الصادر':'Outgoing'}</option>
      </select>
      <button onClick={download} disabled={!matches.length} className="rounded-xl bg-[var(--bg-secondary)] p-3 underline disabled:opacity-40">{ar?'تصدير النتائج CSV':'Export CSV'}</button>
    </div>
    <p role="status" className="py-4 text-sm">{matches.length} / {rows.length} {demo && (ar?' · بيانات تجريبية':' · Sample data')}</p>
    {matches.length ? <TransactionsList transactions={matches} /> :
      <p className="py-5 text-center">{ar?'لا توجد حركات مطابقة':'No matching transactions'}</p>}
    {(query || flow !== 'all') && <button className="py-3 text-sm underline" onClick={()=>{setFlow('all');setQuery('')}}>{ar?'إلغاء التصفية':'Clear filters'}</button>}
  </>
}
