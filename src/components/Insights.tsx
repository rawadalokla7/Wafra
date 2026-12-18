import { useCopy } from '../hooks/useCopy'
import { useState } from 'react'
import {
  type Book,
  type Cat,
  type Wallet,
  forecast,
  localDay,
  totals,
  categories,
  monthAt,
} from '../lib/book'
import { money, catLabel, normalize } from '../lib/labels'
import type { Popup } from './Editor'
export type Context = {
  book: Book
  w: Wallet
  m: string
  open: (p: Popup) => void
  go: (k: Cat) => void
  hide: boolean
}
const swatches = ['#197665', '#bc9042', '#6784a4', '#be7457', '#806d9d', '#68815a', '#95786b']
export function Breakdown({ book, w, m, go, hide }: Context) {
  const { l } = useCopy(),
    { expense, by } = totals(book.entries, w.id, m)
  const list = categories.filter((k) => by[k]).sort((a, b) => by[b]! - by[a]!)
  let sum = 0
  const stops = list
    .map((k, i) => {
      const a = sum
      sum += (by[k]! * 100) / expense
      return swatches[i] + ' ' + a + '% ' + sum + '%'
    })
    .join(',')
  return (
    <section className="paper">
      <h2>{l('أين صُرف المال؟', 'Spending by category')}</h2>
      {!list.length ? (
        <p>{l('أضف مصروفاً لترى التوزيع هنا.', 'Add an expense to see the breakdown.')}</p>
      ) : (
        <>
          <div className="wf-ring" aria-hidden="true" style={{ background: 'conic-gradient(' + stops + ')' }}>
            <div>
              <small>{w.unit}</small>
              <b dir="ltr">{hide ? '••••' : money(expense)}</b>
            </div>
          </div>
          {list.map((k, i) => (
            <button className="line slice" key={k} onClick={() => go(k)}>
              <span>
                <i style={{ background: swatches[i] }} />
                {catLabel(k, l)}
              </span>
              <bdi>{Math.round((by[k]! * 100) / expense)}%</bdi>
            </button>
          ))}
        </>
      )}
    </section>
  )
}
export function Trends(ctx: Context) {
  const { book: b, w, m, hide } = ctx
  const { l, ar } = useCopy(),
    [span, setSpan] = useState('6'),
    [question, ask] = useState(''),
    [answer, respond] = useState('')
  const { now, prev, top, daily, estimate } = forecast(b.entries, w.id, m)
  const val = (n: number) => (hide ? '••••' : money(n, w.unit))
  const bars = Array.from({ length: Number(span) }, (_, i) => {
    const d = monthAt(m, i + 1 - Number(span))
    return { d, ...totals(b.entries, w.id, d) }
  })
  const peak = Math.max(1, ...bars.map((x) => Math.max(x.expense, x.income)))
  const diff = now.expense - prev.expense
  const week = Array.from({ length: 5 }, (_, i) => ({
    label: i * 7 + 1 + '–' + Math.min(i * 7 + 7, new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()),
    n: now.rows
      .filter((r) => !r.pair && r.value < 0 && Math.floor((Number(r.date.slice(-2)) - 1) / 7) === i)
      .reduce((s, r) => s - r.value, 0),
  })).filter((x, i) => i < 4 || x.n > 0)
  function reply(raw: string) {
    const s = normalize(raw)
    const found =
      categories.find((k) => s.includes(normalize(catLabel(k, (a) => a))) || s.includes(k)) ||
      (/مطعم|مطاعم|اكل|restaurant/.test(s) ? 'food' : undefined)
    if (found) return catLabel(found, l) + ' · ' + val(now.by[found] || 0)
    if (/لماذا|ليش|why|فرق|تغير|change/.test(s)) {
      const ranked = categories
        .map((k) => ({ k, d: (now.by[k] || 0) - (prev.by[k] || 0) }))
        .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
      return (
        l('فرق المصروف عن الشهر السابق ', 'Expense change vs previous month ') +
        val(diff) +
        ' · ' +
        l('أكبر تغيّر ', 'Largest shift ') +
        catLabel(ranked[0].k, l) +
        ' ' +
        val(ranked[0].d)
      )
    }
    if (/توقع|forecast|projection/.test(s))
      return l('حسب المتوسط اليومي ', 'Based on daily average ') + val(estimate)
    if (/دخل|income/.test(s)) return l('الدخل ', 'Income ') + val(now.income)
    if (/ادخار|save|saving|هدف/.test(s)) {
      const numbers = s.match(/\d+(?:\.\d+)?/g)?.map(Number)
      if (numbers?.length === 2 && numbers[1] > 0)
        return l('المطلوب شهرياً ', 'Monthly contribution ') + val(Math.ceil((numbers[0] * 100) / numbers[1]))
      return l('الصافي ', 'Net ') + val(now.net)
    }
    if (/spent|spend|صرف|انفاق/.test(s)) return l('المصروف ', 'Spending ') + val(now.expense)
    return l(
      'جرّب اسم فئة أو اكتب «ادخار 3000 في 6 أشهر».',
      'Try a category or type “save 3000 in 6 months”.',
    )
  }
  return (
    <div className="stack">
      <div className="trio">
        {[
          [l('متوسط يومي', 'Daily average'), val(daily)],
          [l('فرق المصروف عن الشهر السابق', 'Expense change vs previous month'), val(diff)],
          [
            m === localDay().slice(0, 7)
              ? l('توقّع آخر الشهر', 'Projected spending')
              : l('المصروف', 'Expenses'),
            val(estimate),
          ],
        ].map(([k, v]) => (
          <div key={k} className="paper">
            <small>{k}</small>
            <h3>
              <bdi>{v}</bdi>
            </h3>
          </div>
        ))}
      </div>
      <section className="paper">
        <div className="line">
          <h2>{l('الدخل والمصروف', 'Income and expenses')}</h2>
          <select aria-label={l('المدة', 'Range')} value={span} onChange={(e) => setSpan(e.target.value)}>
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                {n} {l('أشهر', 'months')}
              </option>
            ))}
          </select>
        </div>
        <p className="legend">
          <i />
          {l('الدخل', 'Income')} <i />
          {l('المصروف', 'Expenses')}
        </p>
        <div className="bars" dir="ltr">
          {bars.map((x) => (
            <div className="col" key={x.d} title={x.d + ' · ' + val(x.income) + ' / ' + val(x.expense)}>
              <div>
                <i style={{ height: (100 * x.income) / peak + '%' }} />
                <i style={{ height: (100 * x.expense) / peak + '%' }} />
              </div>
              <small>{x.d.slice(5)}</small>
            </div>
          ))}
        </div>
        <details>
          <summary>{l('عرض القيم', 'Show values')}</summary>
          {bars.map((x) => (
            <p className="line" key={x.d}>
              <span>{x.d}</span>
              <bdi>{val(x.income)}</bdi>
              <bdi>{val(x.expense)}</bdi>
            </p>
          ))}
        </details>
      </section>
      <div className="columns">
        <section className="paper">
          <h2>{l('مساعد وفرة', 'Wafra helper')}</h2>
          <p>
            {l(
              'حسابات محلية وفق قواعد محددة من سجل الشهر المختار.',
              'Rule-based calculations using this month’s records.',
            )}
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault()
              respond(reply(question))
            }}
          >
            <label>
              {l('اسأل عن إنفاقك', 'Ask about spending')}
              <input
                maxLength={150}
                value={question}
                placeholder={l('ليش تغيّر مصروفي؟', 'Why did spending change?')}
                onChange={(e) => ask(e.target.value)}
              />
            </label>
            <div className="actions">
              {[
                l('ليش تغيّر الإنفاق؟', 'Why the change?'),
                l('الطعام', 'Food'),
                l('ادخار 3000 في 6 أشهر', 'Save 3000 in 6 months'),
              ].map((q) => (
                <button
                  type="button"
                  className="soft"
                  key={q}
                  onClick={() => {
                    ask(q)
                    respond(reply(q))
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
            <button className="primary">{l('احسب', 'Calculate')}</button>
          </form>
          <p aria-live="polite">{!hide && answer}</p>
          <h3>{l('مصاريف أسابيع الشهر', 'Weekly spending')}</h3>
          {week.map((x) => (
            <p className="line" key={x.label}>
              <bdi>{x.label}</bdi>
              <bdi>{val(x.n)}</bdi>
            </p>
          ))}
          {top && (
            <button className="soft" onClick={() => ctx.go(top)}>
              {l('أعلى فئة', 'Top category')} · {catLabel(top, l)}
            </button>
          )}
          <small>
            {ar
              ? 'التوقع = المصروف ÷ الأيام المنقضية × أيام الشهر.'
              : 'Projection = expenses ÷ elapsed days × days in month.'}
          </small>
        </section>
        <Breakdown {...ctx} />
      </div>
    </div>
  )
}
export function Plans({ book: b, w, m, open, hide }: Context) {
  const { l } = useCopy(),
    { by } = totals(b.entries, w.id, m)
  const list = categories.filter((k) => b.limits[w.id + ':' + k])
  const val = (n: number) => (hide ? '••••' : money(n, w.unit))
  return (
    <div className="columns">
      <section className="paper stack">
        <div className="line">
          <h2>{l('ميزانيات شهرية', 'Monthly limits')}</h2>
          <button className="soft" onClick={() => open({ type: 'budget' })}>
            {l('ضبط سقف', 'Set limit')}
          </button>
        </div>
        {!list.length && (
          <p>{l('ابدأ بسقف شهري لفئة مثل الطعام.', 'Set a monthly limit for a category such as food.')}</p>
        )}
        {list.map((k) => {
          const cap = b.limits[w.id + ':' + k],
            used = by[k] || 0
          return (
            <button key={k} className="plan" onClick={() => open({ type: 'budget', cat: k })}>
              <span className="line">
                <b>{catLabel(k, l)}</b>
                <bdi>{Math.round((100 * used) / cap)}%</bdi>
              </span>
              <progress max={cap} value={used} />
              <span className={used >= cap ? 'danger' : ''}>
                {used > cap ? l('تجاوز', 'Over') : l('متبقٍ', 'Left')} <bdi>{val(Math.abs(cap - used))}</bdi>{' '}
                · {l('السقف', 'Limit')} <bdi>{val(cap)}</bdi>
              </span>
            </button>
          )
        })}
      </section>
      <section className="paper stack">
        <div className="line">
          <h2>{l('أهداف الادخار', 'Savings goals')}</h2>
          <button className="soft" onClick={() => open({ type: 'goal' })}>
            {l('إضافة هدف', 'Add goal')}
          </button>
        </div>
        {!b.targets.some((g) => g.wallet === w.id) && (
          <p>
            {l(
              'اختر مبلغاً وموعداً وسنحسب المطلوب شهرياً.',
              'Choose a target date and amount to see monthly steps.',
            )}
          </p>
        )}
        {b.targets
          .filter((g) => g.wallet === w.id)
          .map((g) => {
            const filled = g.log.reduce((s, x) => s + x.amount, 0),
              left = g.amount - filled,
              today = localDay(),
              n = Math.max(
                1,
                12 * (+g.deadline.slice(0, 4) - +today.slice(0, 4)) +
                  (+g.deadline.slice(5, 7) - +today.slice(5, 7)) +
                  1,
              )
            return (
              <article key={g.id} className="plan">
                <div className="line">
                  <h3>{g.name || l('رحلة الصيف', 'Summer trip')}</h3>
                  <span>{g.deadline}</span>
                </div>
                <progress value={filled} max={g.amount} />
                <bdi>
                  {val(filled)} / {val(g.amount)}
                </bdi>
                <p>
                  {left === 0
                    ? l('اكتمل الهدف', 'Goal reached')
                    : g.deadline < today
                      ? l('انتهت المهلة', 'Past due')
                      : l('شهرياً بدءاً من الآن ', 'Monthly from now ') + val(Math.ceil(left / n))}
                </p>
                <div className="actions">
                  {left > 0 && (
                    <button className="primary" onClick={() => open({ type: 'deposit', target: g })}>
                      {l('تسجيل ادخار', 'Log savings')}
                    </button>
                  )}
                  <button className="wf-outline" onClick={() => open({ type: 'goal', target: g })}>
                    {l('تعديل', 'Edit')}
                  </button>
                </div>
                <details>
                  <summary>{l('سجل الادخار', 'Savings history')}</summary>
                  {g.log.map((x) => (
                    <p className="line" key={x.id}>
                      {x.date}
                      <bdi>{val(x.amount)}</bdi>
                    </p>
                  ))}
                </details>
              </article>
            )
          })}
      </section>
    </div>
  )
}
