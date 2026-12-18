import { useEffect, useState } from 'react'
import { Card } from '../ui/Card'
import { parseRates, ratesUrl, type Quote } from '../../lib/referenceRates'

export function ReferenceRates({ ar }: { ar: boolean }) {
  const [quotes, setQuotes] = useState<Quote[] | null>(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const request = new AbortController()
    const timeout = setTimeout(() => request.abort(), 10000)
    let mounted = true
    fetch(ratesUrl, { signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then(async (response) => {
        if (!response.ok) throw new Error('Rate feed unavailable')
        const rows = parseRates(await response.json())
        if (mounted) setQuotes(rows)
      })
      .catch(() => {
        if (mounted) setQuotes([])
      })
      .finally(() => clearTimeout(timeout))
    return () => {
      mounted = false
      clearTimeout(timeout)
      request.abort()
    }
  }, [retry])
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-bold">
          {ar ? 'قيمة دولار واحد بعملات الخليج' : 'One US dollar in Gulf currencies'}
        </h2>
        <a className="text-xs underline" href="https://frankfurter.dev/" target="_blank" rel="noreferrer">
          Frankfurter ↗
        </a>
      </div>
      <div role="status" className="mt-4">
        {quotes === null ? (
          <p>{ar ? 'جاري جلب الأسعار…' : 'Loading rates…'}</p>
        ) : quotes.length === 0 ? (
          <p className="text-sm">
            {ar ? 'لا تتوفر أسعار حديثة. ' : 'Recent rates unavailable. '}
            <button
              className="underline"
              onClick={() => {
                setQuotes(null)
                setRetry((v) => v + 1)
              }}
            >
              {ar ? 'إعادة المحاولة' : 'Retry'}
            </button>
          </p>
        ) : (
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {quotes.map((q) => (
              <div key={q.quote} dir="ltr" className="rounded-xl bg-[var(--bg-secondary)] p-3">
                <dt className="text-xs font-semibold text-[var(--text-secondary)]">{q.quote}</dt>
                <dd className="my-1 text-xl font-bold tabular-nums">
                  {q.rate.toLocaleString('en-US', { maximumFractionDigits: 6 })}
                </dd>
                <dd className="text-xs text-[var(--text-secondary)]">
                  <time dateTime={q.date}>{q.date}</time>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <p className="mt-3 text-xs text-[var(--text-secondary)]">
        {ar
          ? 'أسعار مرجعية بتاريخ النشر الظاهر لكل عملة. لا تُستخدم لتنفيذ التحويلات أو حساب الرصيد.'
          : 'Dated reference rates only. Transfers and balances do not use this feed.'}
      </p>
    </Card>
  )
}
