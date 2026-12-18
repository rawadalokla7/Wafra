import { Preferences } from '../components/Preferences'
import { useCopy } from '../hooks/useCopy'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Home,
  ChartColumn,
  Target,
  Settings,
  ReceiptText,
  Search,
  Eye,
  EyeOff,
  Bell,
  Plus,
  ChevronLeft,
  ChevronRight,
  Printer,
  Download,
} from 'lucide-react'
import { Brand, Theme, type ThemeProps } from '../components/Brand'
import { Scenery } from '../components/Scenery'
import { Editor, Modal, type Popup } from '../components/Editor'
import { Breakdown, Plans, Trends } from '../components/Insights'
import { ReferenceRates } from '../components/dashboard/ReferenceRates'
import {
  sample,
  balance,
  categories,
  totals,
  localDay,
  monthAt,
  recurring,
  type Book,
  type Entry,
  type Cat,
} from '../lib/book'
import { money, catLabel, entryName, download, csv, normalize } from '../lib/labels'
import { openBook, eraseLocal, save, pref, remember, type Snapshot, type Mode } from '../lib/storage'
type Props = ThemeProps & { cloudId?: string; exit?: () => Promise<void> }
const routes = ['overview', 'entries', 'analysis', 'plans', 'settings']
export default function Workspace(props: Props) {
  const [params] = useSearchParams()
  const mode = props.cloudId ? 'cloud' : params.get('mode') === 'local' ? 'local' : 'demo'
  return <Loader key={props.cloudId || mode} {...props} mode={mode} />
}
function Loader(p: Props & { mode: Mode }) {
  const { l } = useCopy()
  const [snap, set] = useState<Snapshot>(),
    [error, fail] = useState(false)
  useEffect(() => {
    let on = true
    openBook(p.mode, p.cloudId || '')
      .then((s) => {
        if (on) set(s)
      })
      .catch(() => {
        if (on) fail(true)
      })
    return () => {
      on = false
    }
  }, [p.mode, p.cloudId])
  if (error)
    return (
      <main className="gate paper">
        <Brand />
        <h1>{l('تعذر فتح السجل', 'Unable to open ledger')}</h1>
        <p>
          {l(
            'تحقق من الاتصال ومساحة التخزين. لم نستبدل بياناتك.',
            'Check storage and connection. Your records have not been overwritten.',
          )}
        </p>
        <button className="primary" onClick={() => location.reload()}>
          {l('إعادة المحاولة', 'Retry')}
        </button>
        {p.exit && <button onClick={p.exit}>{l('خروج', 'Sign out')}</button>}
      </main>
    )
  if (!snap)
    return (
      <p role="status" className="loading">
        {l('جارٍ فتح السجل…', 'Opening ledger…')}
      </p>
    )
  return <Ledger {...p} snap={snap} set={set} />
}
function Ledger({
  mode,
  cloudId,
  snap,
  set,
  exit,
  ...theme
}: Props & { mode: Mode; snap: Snapshot; set: (s: Snapshot) => void }) {
  const { l, ar } = useCopy(),
    b = snap.book,
    [params, route] = useSearchParams(),
    today = localDay(),
    current = today.slice(0, 7)
  const page = params.get('tab') || '',
    tab = routes.includes(page) ? page : 'overview',
    demo = mode === 'demo'
  const labels = [
    l('نظرة عامة', 'Overview'),
    l('المعاملات', 'Entries'),
    l('التحليلات', 'Insights'),
    l('الخطط', 'Plans'),
    l('الإعدادات', 'Settings'),
  ]
  const icons = [Home, ReceiptText, ChartColumn, Target, Settings]
  const [id, pick] = useState(b.primary),
    [m, month] = useState(current),
    [pop, show] = useState<Popup>(),
    [busy, wait] = useState(false),
    [issue, warn] = useState(''),
    [notice, notify] = useState(false),
    [hidden, mask] = useState(() => pref('hidden') === '1'),
    [query, search] = useState(''),
    [flow, filter] = useState(''),
    [cat, category] = useState(''),
    [from, start] = useState(''),
    [until, end] = useState(''),
    [low, min] = useState(''),
    [high, max] = useState(''),
    [all, range] = useState(false),
    [rates, loadRates] = useState(false),
    [message, tell] = useState('')
  const lock = useRef(false),
    w = b.wallets.find((a) => a.id === id) || b.wallets[0],
    unit = w.unit
  const val = (n: number, u = unit) => (hidden ? '••••' : money(n, u))
  function nav(x: string) {
    const next = new URLSearchParams(params)
    if (x === 'overview') next.delete('tab')
    else next.set('tab', x)
    route(next)
    window.scrollTo(0, 0)
  }
  function clear() {
    search('')
    filter('')
    category('')
    start('')
    end('')
    min('')
    max('')
    range(false)
  }
  function drill(k: Cat) {
    clear()
    category(k)
    nav('entries')
  }
  function open(p: Popup) {
    if (hidden && !['reset', 'erase', 'restore'].includes(p.type)) {
      tell(l('أظهر الأرقام أولاً', 'Reveal amounts first'))
      return
    }
    warn('')
    show(p)
  }
  const ctx = { book: b, w, m, open, go: drill, hide: hidden }
  const label = (e: Entry) => entryName(e, l)
  const summary = totals(b.entries, w.id, m)
  const rows = (all ? totals(b.entries, w.id, '') : summary).rows.filter(
    (e) =>
      (!cat || e.cat === cat) &&
      (!flow || (flow === 'move' ? e.pair : !e.pair && (flow === 'in' ? e.value > 0 : e.value < 0))) &&
      (!from || e.date >= from) &&
      (!until || e.date <= until) &&
      (!low || Math.abs(e.value) >= Number(low) * 100) &&
      (!high || Math.abs(e.value) <= Number(high) * 100) &&
      normalize([label(e), e.note, e.date, catLabel(e.cat, l), e.value / 100].join(' ')).includes(
        normalize(query),
      ),
  )
  const alerts = categories
    .filter((k) => b.limits[w.id + ':' + k] && (summary.by[k] || 0) >= b.limits[w.id + ':' + k] * 0.8)
    .map((k) => catLabel(k, l) + ' · ' + Math.round((100 * summary.by[k]!) / b.limits[w.id + ':' + k]) + '%')
  for (const g of b.targets.filter((a) => a.wallet === w.id)) {
    const n = g.log.reduce((s, x) => s + x.amount, 0)
    if (n >= g.amount || g.deadline <= today)
      alerts.push(
        (g.name || l('رحلة الصيف', 'Summer trip')) +
          ' · ' +
          (n >= g.amount ? l('مكتمل', 'Complete') : l('حلّ الموعد', 'Due')),
      )
  }
  useEffect(() => {
    if (!message) return
    const t = setTimeout(() => tell(''), 3000)
    return () => clearTimeout(t)
  }, [message])
  async function commit(next: Book, wallet?: string, receipt?: Entry) {
    if (lock.current) return
    lock.current = true
    wait(true)
    warn('')
    try {
      if (pop?.type === 'erase') {
        await eraseLocal(snap)
        location.reload()
        return
      }
      if (pop?.type === 'reset') {
        next = sample()
        wallet = next.primary
      }
      const result = await save(mode, cloudId || '', snap, recurring(next))
      set(result)
      if (wallet) {
        pick(wallet)
        clear()
      }
      if (pop?.type === 'reset' || pop?.type === 'restore') month(current)
      if (receipt) {
        month(receipt.date.slice(0, 7))
        clear()
        show({ type: 'detail', entry: receipt })
      } else show(undefined)
      tell(l('تم الحفظ', 'Saved'))
    } catch {
      warn(
        l(
          'لم يتم الحفظ. تحقق من المساحة والاتصال، وأعد تحميل الصفحة إذا تغيّر السجل في تبويب آخر.',
          'Not saved. Check storage and connectivity. Reload if another tab changed the ledger.',
        ),
      )
    } finally {
      wait(false)
      lock.current = false
    }
  }
  function list(items: Entry[]) {
    return items.length ? (
      items.map((e) => (
        <button
          className="entry"
          key={e.id}
          onClick={() => {
            if (!hidden) open({ type: 'detail', entry: e })
            else tell(l('أظهر الأرقام لفتح التفاصيل', 'Reveal amounts to open details'))
          }}
        >
          <span className={'disc ' + (e.value > 0 ? 'plus' : '')}>
            {e.pair ? <ArrowLeftRight /> : e.value > 0 ? <ArrowDownLeft /> : <ArrowUpRight />}
          </span>
          <span>
            <strong>{label(e)}</strong>
            <small>
              {catLabel(e.cat, l)} · <bdi>{e.date}</bdi> {e.repeat ? '↻' : ''}
            </small>
          </span>
          <b dir="ltr" className={e.value > 0 ? 'positive' : ''}>
            {!hidden && e.value > 0 ? '＋' : ''}
            {val(e.value, '')}
          </b>
        </button>
      ))
    ) : (
      <p className="empty">
        {l('لا توجد حركات لهذه الفترة والفلاتر.', 'No entries for these dates and filters.')}
      </p>
    )
  }
  const add = (
    <div className="actions no-print">
      <button className="primary" onClick={() => open({ type: 'expense' })}>
        <ArrowUpRight />
        {l('مصروف', 'Expense')}
      </button>
      <button className="wf-outline" onClick={() => open({ type: 'income' })}>
        <ArrowDownLeft />
        {l('دخل', 'Income')}
      </button>
      <button className="wf-outline" onClick={() => open({ type: b.wallets.length > 1 ? 'move' : 'wallet' })}>
        {b.wallets.length > 1 ? <ArrowLeftRight /> : <Plus />}
        {b.wallets.length > 1 ? l('نقل', 'Move') : l('محفظة', 'Wallet')}
      </button>
    </div>
  )
  const modeLabel = demo
    ? l('تجربة', 'Demo')
    : mode === 'local'
      ? l('على الجهاز', 'On device')
      : l('حساب سحابي', 'Cloud')
  const reversed = ar ? <ChevronRight /> : <ChevronLeft />
  return (
    <div className="workspace">
      <aside>
        <Brand />
        <nav>
          {routes.map((r, i) => {
            const Icon = icons[i]
            return (
              <button
                key={r}
                aria-current={tab === r ? 'page' : undefined}
                onClick={() => {
                  clear()
                  nav(r)
                }}
              >
                <Icon />
                {labels[i]}
              </button>
            )
          })}
        </nav>
        <Link className="soft" to="/privacy">
          {l('الخصوصية', 'Privacy')}
        </Link>
      </aside>
      <div className="canvas">
        <header className="top">
          <Brand />
          <label className="find">
            <Search />
            <input
              type="search"
              value={query}
              aria-label={l('بحث في الحركات', 'Search entries')}
              placeholder={l('بحث في الحركات…', 'Search entries…')}
              onChange={(e) => {
                if (tab !== 'entries') {
                  clear()
                  nav('entries')
                }
                search(e.target.value)
              }}
            />
          </label>
          <div className="tools">
            <Theme {...theme} />
            <button
              className="iconbtn"
              aria-label={l('إخفاء الأرقام أو إظهارها', 'Toggle amounts')}
              onClick={() => {
                remember('hidden', hidden ? '0' : '1')
                mask(!hidden)
              }}
            >
              {hidden ? <EyeOff /> : <Eye />}
            </button>
            <button
              className="iconbtn bell"
              aria-label={l('التنبيهات', 'Notifications')}
              onClick={() => notify(true)}
            >
              <Bell />
              {!!alerts.length && !b.quiet && <i />}
            </button>
          </div>
        </header>
        <main className="board stack">
          <div className="modebar no-print">
            <span>
              <b>{modeLabel}</b>　
              {demo
                ? l('بيانات نموذجية لهذا التبويب فقط', 'Sample records for this tab')
                : mode === 'local'
                  ? l(
                      'حفظ محلي غير مشفّر. استخدم جهازاً خاصاً وصدّر نسخة احتياطية.',
                      'Unencrypted browser storage. Use a private device and keep backups.',
                    )
                  : l('سجل شخصي مستقل', 'Personal cloud ledger')}
            </span>
            <Link to={demo ? '/dashboard?mode=local' : '/dashboard'}>
              {demo ? l('افتح سجلي على الجهاز', 'Open my local ledger') : l('عرض التجربة', 'Open demo')}
            </Link>
          </div>
          <div className="line heading">
            <h1 className="profile">
              {tab === 'overview' && b.owner && (
                <span className={'avatar ' + (b.avatar || '')}>{b.owner[0]}</span>
              )}
              {labels[routes.indexOf(tab)]}
              {tab === 'overview' && b.owner ? ' · ' + b.owner : ''}
            </h1>
            {tab !== 'settings' && (
              <div className="period no-print">
                <select
                  value={w.id}
                  aria-label={l('المحفظة', 'Wallet')}
                  onChange={(e) => {
                    pick(e.target.value)
                    clear()
                  }}
                >
                  {b.wallets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} {a.unit}
                    </option>
                  ))}
                </select>
                <div className="steps">
                  <button
                    aria-label={l('السابق', 'Previous')}
                    disabled={m <= '2000-01'}
                    onClick={() => {
                      month(monthAt(m, -1))
                      range(false)
                    }}
                  >
                    {reversed}
                  </button>
                  <input
                    type="month"
                    aria-label={l('الشهر', 'Month')}
                    min="2000-01"
                    max={current}
                    value={m}
                    onChange={(e) => {
                      if (e.target.value && e.target.validity.valid) {
                        month(e.target.value)
                        range(false)
                      }
                    }}
                  />
                  <button
                    disabled={m >= current}
                    aria-label={l('التالي', 'Next')}
                    onClick={() => {
                      month(monthAt(m, 1))
                      range(false)
                    }}
                  >
                    {ar ? <ChevronLeft /> : <ChevronRight />}
                  </button>
                </div>
              </div>
            )}
          </div>
          {issue && !pop && <p role="alert">{issue}</p>}
          <span className={message ? 'toast' : 'sr-only'} role="status">
            {message}
          </span>
          {tab === 'overview' && (
            <>
              <div className="columns heroRow">
                <div className="landcard">
                  <Scenery />
                  <div>
                    <span>
                      {l('الرصيد الحالي', 'Current balance')} · {w.name || w.unit}
                    </span>
                    <strong dir="ltr">{val(balance(b, w.id))}</strong>
                    <button className="glass" onClick={() => open({ type: 'wallet' })}>
                      <Plus />
                      {l('محفظة', 'Wallet')}
                    </button>
                  </div>
                </div>
                <section className="paper summary">
                  <div className="line">
                    <h2>{l('صافي الشهر', 'Monthly net')}</h2>
                    <small>{m}</small>
                  </div>
                  <strong dir="ltr">{val(summary.net)}</strong>
                  <div className="twins">
                    <div>
                      <ArrowDownLeft />
                      {l('الدخل', 'Income')}
                      <strong dir="ltr">{val(summary.income, '')}</strong>
                    </div>
                    <div>
                      <ArrowUpRight />
                      {l('المصروف', 'Expenses')}
                      <strong dir="ltr">{val(summary.expense, '')}</strong>
                    </div>
                  </div>
                  <small>
                    {l('نسبة الادخار', 'Savings rate')} ·{' '}
                    {hidden || !summary.income ? '—' : Math.round((100 * summary.net) / summary.income) + '%'}
                  </small>
                </section>
              </div>
              {add}
              <div className="columns">
                <section className="paper">
                  <div className="line">
                    <h2>{l('أحدث الحركات', 'Recent activity')}</h2>
                    <button
                      className="soft"
                      onClick={() => {
                        clear()
                        nav('entries')
                      }}
                    >
                      {l('عرض الكل', 'View all')}
                    </button>
                  </div>
                  {list(summary.rows.slice(0, 5))}
                </section>
                <Breakdown {...ctx} />
              </div>
              <details onToggle={(e) => loadRates(e.currentTarget.open)}>
                <summary>{l('أسعار الصرف المرجعية', 'Reference exchange rates')}</summary>
                {rates && <ReferenceRates ar={ar} />}
              </details>
            </>
          )}
          {tab === 'entries' && (
            <>
              {add}
              <section className="paper stack">
                <div className="filters no-print">
                  <label>
                    {l('بحث', 'Search')}
                    <input type="search" value={query} onChange={(e) => search(e.target.value)} />
                  </label>
                  <label>
                    {l('النوع', 'Flow')}
                    <select value={flow} onChange={(e) => filter(e.target.value)}>
                      <option value="">{l('الكل', 'All')}</option>
                      <option value="in">{l('دخل', 'Income')}</option>
                      <option value="out">{l('مصروف', 'Expense')}</option>
                      <option value="move">{l('نقل', 'Move')}</option>
                    </select>
                  </label>
                  <label>
                    {l('الفئة', 'Category')}
                    <select value={cat} onChange={(e) => category(e.target.value)}>
                      <option value="">{l('الكل', 'All')}</option>
                      {categories.map((k) => (
                        <option key={k} value={k}>
                          {catLabel(k, l)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {l('من تاريخ', 'From')}
                    <input
                      type="date"
                      value={from}
                      onChange={(e) => {
                        start(e.target.value)
                        range(true)
                      }}
                    />
                  </label>
                  <label>
                    {l('حتى', 'Until')}
                    <input
                      type="date"
                      value={until}
                      onChange={(e) => {
                        end(e.target.value)
                        range(true)
                      }}
                    />
                  </label>
                  <label>
                    {l('أدنى مبلغ', 'Min')}
                    <input
                      type="number"
                      step=".01"
                      min="0"
                      value={low}
                      onChange={(e) => min(e.target.value)}
                    />
                  </label>
                  <label>
                    {l('أعلى مبلغ', 'Max')}
                    <input
                      type="number"
                      step=".01"
                      min="0"
                      value={high}
                      onChange={(e) => max(e.target.value)}
                    />
                  </label>
                  <label className="tick">
                    <input type="checkbox" checked={all} onChange={(e) => range(e.target.checked)} />
                    {l('كل الأشهر', 'All months')}
                  </label>
                </div>
                <div className="line">
                  <b>
                    {modeLabel} · {w.name} {unit} · {all ? l('كل الأشهر', 'All months') : m} · {rows.length}
                  </b>
                  <div className="actions no-print">
                    <button onClick={clear}>{l('مسح الفلاتر', 'Clear filters')}</button>
                    <button
                      disabled={!rows.length || hidden}
                      className="soft"
                      onClick={() =>
                        download(
                          'wafra-' + mode + '-' + unit + '.csv',
                          csv(rows, unit, l),
                          'text/csv;charset=utf-8',
                        )
                      }
                    >
                      <Download /> CSV
                    </button>
                    <button disabled={!rows.length || hidden} className="soft" onClick={() => window.print()}>
                      <Printer /> PDF
                    </button>
                  </div>
                </div>
                <div>{list(rows)}</div>
              </section>
            </>
          )}
          {tab === 'analysis' && <Trends key={id + m + ar + hidden + snap.revision} {...ctx} />}
          {tab === 'plans' && <Plans {...ctx} />}
          {tab === 'settings' && (
            <Preferences {...{ snap, mode, busy, w, m, open, commit, val, pick, warn, exit }} />
          )}
        </main>
      </div>
      {notice && (
        <Modal close={() => notify(false)} title={l('تنبيهات المحفظة', 'Wallet alerts')}>
          <p>{m}</p>
          {alerts.length ? (
            alerts.map((a, i) => <p key={i}>{a}</p>)
          ) : (
            <p>
              {l(
                'لا تنبيهات حالياً. يظهر تنبيه عند بلوغ 80% من الميزانية.',
                'Nothing due. Alerts start at 80% of your budget.',
              )}
            </p>
          )}
          <button
            className="primary"
            onClick={() => {
              notify(false)
              nav('plans')
            }}
          >
            {l('الخطط', 'Plans')}
          </button>
        </Modal>
      )}
      {pop && (
        <Editor
          key={pop.type}
          mode={mode}
          busy={busy}
          issue={issue}
          pop={pop}
          book={b}
          wallet={w}
          close={() => {
            if (!lock.current) show(undefined)
          }}
          submit={commit}
          swap={open}
        />
      )}
    </div>
  )
}
