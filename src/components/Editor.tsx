import { useCopy } from '../hooks/useCopy'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X, Printer } from 'lucide-react'
import {
  type Book,
  type Entry,
  type Target,
  type Cat,
  type Wallet,
  uid,
  localDay,
  cents,
  balance,
  exchange,
  categories,
  monthAt,
} from '../lib/book'
import { catLabel, entryName, money, units } from '../lib/labels'
export type Popup = {
  type:
    | 'wallet'
    | 'income'
    | 'expense'
    | 'move'
    | 'goal'
    | 'deposit'
    | 'budget'
    | 'detail'
    | 'reset'
    | 'restore'
    | 'erase'
    | 'removeWallet'
  entry?: Entry
  target?: Target
  wallet?: Wallet
  cat?: Cat
  backup?: Book
}
export function Modal({ close, title, children }: { close: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const { l } = useCopy()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby="modal-heading"
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="line">
        <h2 id="modal-heading">{title}</h2>
        <button type="button" className="iconbtn no-print" onClick={close} aria-label={l('إغلاق', 'Close')}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Editor({
  pop,
  book: b,
  wallet: w,
  close,
  submit,
  swap,
  busy,
  issue,
  mode,
}: {
  pop: Popup
  book: Book
  wallet: Wallet
  close: () => void
  submit: (v: Book, id?: string, receipt?: Entry) => void
  swap: (p: Popup) => void
  busy: boolean
  issue: string
  mode: string
}) {
  const { l } = useCopy(),
    { type: t, entry: e, target: g, wallet: existing, cat } = pop
  const today = localDay(),
    editing = t === 'income' || t === 'expense',
    key = useRef(uid())
  const [problem, set] = useState(''),
    [remove, ask] = useState(false),
    [dest, to] = useState(b.wallets.find((a) => a.id !== w.id)?.id ?? ''),
    [review, check] = useState<Book | null>(null)
  const other = b.wallets.find((a) => a.id === dest),
    unit = w.unit
  const title = {
    income: l('تسجيل دخل', 'Record income'),
    expense: l('تسجيل مصروف', 'Record expense'),
    move: l('نقل بين محافظي', 'Move between wallets'),
    goal: l('هدف ادخار', 'Savings goal'),
    deposit: l('تسجيل ادخار', 'Log savings'),
    wallet: l('المحفظة', 'Wallet'),
    budget: l('سقف شهري', 'Monthly limit'),
    detail: l('تفاصيل الحركة', 'Entry details'),
    reset: l('بدء تجربة جديدة', 'Restart demo'),
    restore: l('استعادة نسخة', 'Restore backup'),
    erase: l('مسح سجلي المحلي', 'Erase local data'),
    removeWallet: l('حذف المحفظة', 'Remove wallet'),
  }[t]
  const invalid = l(
    'تحقق من الاسم والمبلغ. يُسمح بمنزلتين عشريتين فقط.',
    'Check the name and amount. Use up to two decimals.',
  )
  function send(form: FormData) {
    const f = (name: string) => String(form.get(name) || '').trim(),
      name = f('name'),
      note = f('note'),
      v = cents(f('amount'), t === 'wallet' || t === 'budget'),
      date = f('date'),
      c = f('cat') as Cat
    set('')
    if (remove) {
      if (e) {
        const entries = b.entries.filter((x) => (e.pair ? x.pair !== e.pair : x.id !== e.id))
        return submit({ ...b, entries, skips: e.source ? [...(b.skips || []), e.id] : b.skips })
      }
      if (g) return submit({ ...b, targets: b.targets.filter((x) => x.id !== g.id) })
    }
    if (t === 'restore' && pop.backup) return submit(pop.backup, pop.backup.primary)
    if (t === 'removeWallet') {
      if (
        b.wallets.length === 1 ||
        b.entries.some((a) => a.wallet === w.id) ||
        b.targets.some((a) => a.wallet === w.id) ||
        w.start
      )
        return set(
          l('لا يمكن حذف محفظة مستخدمة أو وحيدة.', 'Only an empty, additional wallet can be removed.'),
        )
      const wallets = b.wallets.filter((x) => x.id !== w.id)
      return submit(
        {
          ...b,
          wallets,
          primary: b.primary === w.id ? wallets[0].id : b.primary,
          limits: Object.fromEntries(Object.entries(b.limits).filter(([k]) => !k.startsWith(w.id + ':'))),
        },
        wallets[0].id,
      )
    }
    if (t === 'reset' || t === 'erase') return submit(b)
    if (review) return submit(review, undefined, review.entries[0])
    if (v === null || ((editing || t === 'wallet' || t === 'goal') && !name)) return set(invalid)
    if (t === 'wallet') {
      const wallet = { id: existing?.id || key.current, name, unit: existing?.unit || f('unit'), start: v }
      return submit(
        {
          ...b,
          wallets: existing
            ? b.wallets.map((a) => (a.id === wallet.id ? wallet : a))
            : [...b.wallets, wallet],
        },
        wallet.id,
      )
    }
    if (editing) {
      const row: Entry = {
        id: e?.id || key.current,
        wallet: w.id,
        name,
        value: t === 'income' ? v : -v,
        cat: c,
        note,
        date,
        repeat: !!f('repeat'),
        source: e?.source,
      }
      return submit({ ...b, entries: [row, ...b.entries.filter((x) => x.id !== row.id)] }, undefined, row)
    }
    if (t === 'move' && other) {
      const received = other.unit === unit ? v : cents(f('received'))
      if (!received || v > balance(b, w.id))
        return set(
          l('تحقق من المبلغ المستلم والرصيد المتاح.', 'Check the received amount and available balance.'),
        )
      return check(exchange(b, w.id, dest, v, received, today, note, key.current))
    }
    if (t === 'goal' || t === 'deposit') {
      const log = g?.log ?? [],
        filled = log.reduce((a, x) => a + x.amount, 0)
      if ((t === 'deposit' && g && filled + v > g.amount) || (t === 'goal' && v < filled))
        return set(l('المبلغ لا يتوافق مع الرصيد المدّخر.', 'Amount conflicts with saved total.'))
      const item =
        t === 'deposit' && g
          ? { ...g, log: [...log, { id: key.current, date: today, amount: v }] }
          : { id: g?.id || key.current, wallet: w.id, name, amount: v, deadline: date, log }
      return submit({ ...b, targets: [item, ...b.targets.filter((x) => x.id !== item.id)] })
    }
    if (t === 'budget') return submit({ ...b, limits: { ...b.limits, [w.id + ':' + c]: v } })
  }
  const amount = (label: string, value?: number, id = 'amount') => (
    <label>
      {label}
      <input
        required
        inputMode="decimal"
        name={id}
        dir="ltr"
        maxLength={14}
        placeholder="0.00"
        defaultValue={value === undefined ? '' : (value / 100).toFixed(2)}
      />
    </label>
  )
  const canDelete = !!(e || (g && t === 'goal'))
  return (
    <Modal title={title} close={close}>
      <form
        className="stack"
        onSubmit={(ev) => {
          ev.preventDefault()
          if (!busy) send(new FormData(ev.currentTarget))
        }}
      >
        {remove || ['erase', 'reset', 'restore', 'removeWallet'].includes(t) ? (
          <p>
            {remove
              ? l(
                  'حذف السجل المحدد؟ النقل يُحذف من الطرفين.',
                  'Delete this record? Transfers are removed from both wallets.',
                )
              : t === 'restore'
                ? l(
                    'ستحل النسخة محل السجل الحالي بالكامل.',
                    'This backup replaces the entire current ledger.',
                  )
                : l(
                    'سيُحذف المحتوى المحدد نهائياً. تأكد من حفظ نسخة أولاً.',
                    'This permanently clears the selected data. Save a backup first.',
                  )}
          </p>
        ) : t === 'detail' && e ? (
          <div className="receipt">
            <p>
              {l('وفرة · قيد شخصي', 'Wafra · Personal record')} ·{' '}
              {mode === 'demo' ? l('تجربة', 'Demo') : unit}
            </p>
            <h3>{entryName(e, l)}</h3>
            <strong dir="ltr">{money(e.value, unit)}</strong>
            <p>
              {e.date} · {catLabel(e.cat, l)}
            </p>
            <p>{e.note}</p>
            <small dir="ltr">{e.pair || e.id}</small>
            <p>{l('للتتبّع فقط، لا يُثبت تنفيذ دفعة.', 'For tracking only. Not proof of payment.')}</p>
          </div>
        ) : review ? (
          <>
            <p>
              {w.name || unit} → {other?.name || other?.unit}
            </p>
            <b dir="ltr">
              {money(-review.entries[0].value, unit)} → {money(review.entries[1].value, other?.unit)}
            </b>
            <p>{review.entries[0].note}</p>
            <small>{l('تسجيل داخلي فقط. لا تُرسل أموال.', 'Ledger entry only. No funds are sent.')}</small>
          </>
        ) : (
          <>
            {(editing || t === 'wallet' || t === 'goal') && (
              <label>
                {l('الاسم', 'Name')}
                <input
                  name="name"
                  required
                  maxLength={60}
                  defaultValue={
                    e?.name ||
                    g?.name ||
                    existing?.name ||
                    (g ? l('رحلة الصيف', 'Summer trip') : existing?.unit)
                  }
                />
              </label>
            )}
            {t === 'wallet' && !existing && (
              <label>
                {l('العملة', 'Currency')}
                <select name="unit">
                  {units.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </label>
            )}
            {t === 'move' && (
              <>
                <small>
                  {l('المتاح', 'Available')} <bdi>{money(balance(b, w.id), unit)}</bdi>
                </small>
                <label>
                  {l('إلى محفظة', 'Destination')}
                  <select required value={dest} onChange={(ev) => to(ev.target.value)}>
                    {b.wallets
                      .filter((a) => a.id !== w.id)
                      .map((a) => (
                        <option value={a.id} key={a.id}>
                          {a.name} {a.unit}
                        </option>
                      ))}
                  </select>
                </label>
              </>
            )}
            {(editing || t === 'budget') && (
              <label>
                {l('الفئة', 'Category')}
                <select name="cat" defaultValue={cat || e?.cat || (t === 'income' ? 'salary' : 'food')}>
                  {categories.map((k) => (
                    <option key={k} value={k}>
                      {catLabel(k, l)}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {amount(
              t === 'wallet'
                ? l('الرصيد الافتتاحي', 'Opening balance')
                : l('المبلغ', 'Amount') + ' · ' + unit,
              t === 'wallet'
                ? (existing?.start ?? 0)
                : t === 'budget' && cat
                  ? b.limits[w.id + ':' + cat]
                  : t === 'goal'
                    ? g?.amount
                    : e
                      ? Math.abs(e.value)
                      : undefined,
            )}
            {t === 'budget' && (
              <small>{l('ضع صفراً لإلغاء السقف.', 'Enter zero to remove this limit.')}</small>
            )}
            {t === 'move' &&
              other &&
              other.unit !== unit &&
              amount(
                l('المبلغ المستلم حسب صرفك الفعلي', 'Actual amount received') + ' · ' + other.unit,
                undefined,
                'received',
              )}
            {(editing || t === 'goal') && (
              <label>
                {t === 'goal' ? l('موعد الهدف', 'Target date') : l('التاريخ', 'Date')}
                <input
                  required
                  type="date"
                  name="date"
                  min={t === 'goal' && !g ? today : '2000-01-01'}
                  max={t === 'goal' ? '2099-12-31' : today}
                  defaultValue={t === 'goal' ? g?.deadline || monthAt(today, 6) + '-01' : e?.date || today}
                />
              </label>
            )}
            {(editing || t === 'move') && (
              <label>
                {l('ملاحظة', 'Note')}
                <input name="note" maxLength={250} defaultValue={e?.note} />
              </label>
            )}
            {editing && !e?.source && (
              <label className="tick">
                <input name="repeat" type="checkbox" defaultChecked={e?.repeat} />
                {l('تكرار شهري عند فتح السجل', 'Repeat monthly when ledger opens')}
              </label>
            )}
            {t === 'deposit' && (
              <p>
                {l(
                  'تخصيص ادخار فقط، لا يغيّر رصيد المحفظة.',
                  'An allocation only. Wallet balance stays unchanged.',
                )}
              </p>
            )}
          </>
        )}
        {(problem || issue) && <p role="alert">{problem || issue}</p>}
        <div className="actions no-print">
          {t === 'detail' && !remove && e ? (
            <>
              <button type="button" className="primary" onClick={() => window.print()}>
                <Printer /> PDF
              </button>
              {!e.pair && (
                <button
                  type="button"
                  className="wf-outline"
                  onClick={() => swap({ type: e.value < 0 ? 'expense' : 'income', entry: e })}
                >
                  {l('تعديل', 'Edit')}
                </button>
              )}
            </>
          ) : (
            <button className="primary" disabled={busy}>
              {remove || review || ['reset', 'restore', 'erase', 'removeWallet'].includes(t)
                ? l('تأكيد', 'Confirm')
                : t === 'move'
                  ? l('مراجعة', 'Review')
                  : l('حفظ', 'Save')}
            </button>
          )}
          {canDelete && !remove && (
            <button
              type="button"
              className="danger"
              onClick={(ev) => {
                ev.preventDefault()
                ask(true)
              }}
            >
              {l('حذف', 'Delete')}
            </button>
          )}
          <button type="button" className="soft" onClick={close}>
            {l('إلغاء', 'Cancel')}
          </button>
        </div>
      </form>
    </Modal>
  )
}
