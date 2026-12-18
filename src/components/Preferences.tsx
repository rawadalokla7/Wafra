import { lazy, Suspense } from 'react'
import { Link } from 'react-router-dom'
import { useCopy } from '../hooks/useCopy'
import { balance, localDay, valid, type Wallet, type Book } from '../lib/book'
import { download } from '../lib/labels'
import { digest } from '../lib/digest'
import type { Popup } from './Editor'
import type { Mode, Snapshot } from '../lib/storage'
const Mfa = lazy(() => import('./dashboard/MfaSettings').then((m) => ({ default: m.MfaSettings })))
type Props = {
  snap: Snapshot
  mode: Mode
  busy: boolean
  w: Wallet
  m: string
  open: (p: Popup) => void
  commit: (b: Book, wallet?: string) => Promise<void>
  val: (n: number, u?: string) => string
  pick: (id: string) => void
  warn: (msg: string) => void
  exit?: () => Promise<void>
}
export function Preferences({ snap, mode, busy, w, m, open, commit, val, pick, warn, exit }: Props) {
  const { l } = useCopy(),
    b = snap.book,
    today = localDay(),
    demo = mode === 'demo'
  return (
    <>
      <div className="columns">
        <section className="paper stack">
          <h2>{l('تفضيلاتي', 'Preferences')}</h2>
          <form
            key={snap.revision}
            className="stack"
            onSubmit={(ev) => {
              ev.preventDefault()
              const f = new FormData(ev.currentTarget)
              commit(
                {
                  ...b,
                  owner: String(f.get('owner')).trim(),
                  avatar: String(f.get('avatar')),
                  primary: String(f.get('primary')),
                  quiet: !f.get('alerts'),
                },
                String(f.get('primary')),
              )
            }}
          >
            <label>
              {l('الاسم الظاهر', 'Display name')}
              <input autoComplete="off" name="owner" defaultValue={b.owner} maxLength={36} />
            </label>
            <label>
              {l('لون رمز الحساب', 'Avatar colour')}
              <select name="avatar" defaultValue={b.avatar || 'green'}>
                <option value="green">{l('أخضر', 'Emerald')}</option>
                <option value="sand">{l('ذهبي', 'Gold')}</option>
                <option value="slate">{l('أزرق', 'Blue')}</option>
              </select>
            </label>
            <label>
              {l('المحفظة والعملة الافتراضيتان', 'Default wallet and currency')}
              <select name="primary" defaultValue={b.primary}>
                {b.wallets.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.name} {a.unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="tick">
              <input type="checkbox" name="alerts" defaultChecked={!b.quiet} />
              {l('مؤشر تنبيهات الميزانية والأهداف', 'Budget and goal indicator')}
            </label>
            <button className="primary" disabled={busy}>
              {l('حفظ', 'Save')}
            </button>
          </form>
          <h2>{l('محافظي', 'My wallets')}</h2>
          {b.wallets.map((a) => (
            <div key={a.id} className="line">
              <button className="soft" onClick={() => open({ type: 'wallet', wallet: a })}>
                {a.name} {a.unit} · {l('تعديل', 'Edit')}
              </button>
              <bdi>{val(balance(b, a.id), a.unit)}</bdi>
              {!a.start &&
                b.wallets.length > 1 &&
                !b.entries.some((e) => e.wallet === a.id) &&
                !b.targets.some((g) => g.wallet === a.id) && (
                  <button
                    className="danger"
                    onClick={() => {
                      pick(a.id)
                      open({ type: 'removeWallet' })
                    }}
                  >
                    {l('حذف', 'Delete')}
                  </button>
                )}
            </div>
          ))}
          <button className="wf-outline" onClick={() => open({ type: 'wallet' })}>
            {l('إضافة محفظة', 'Add wallet')}
          </button>
        </section>
        <section className="paper stack">
          <h2>{l('بياناتي', 'My data')}</h2>
          <p>
            {l(
              'النسخة الاحتياطية تتضمن جميع مبالغك وملاحظاتك دون تشفير. احفظها في مكان آمن.',
              'Backups include amounts and notes in plain text. Keep them private.',
            )}
          </p>
          <button
            className="wf-outline"
            onClick={() =>
              download('wafra-' + mode + '-' + today + '.json', JSON.stringify(b), 'application/json')
            }
          >
            {l('تنزيل نسخة احتياطية', 'Download backup')}
          </button>
          {!demo && (
            <label>
              {l('استعادة من ملف', 'Restore from file')}
              <input
                type="file"
                accept=".json"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  e.target.value = ''
                  if (!file) return
                  try {
                    if (file.size > 3000000) throw Error()
                    const v = JSON.parse(await file.text())
                    if (!valid(v)) throw Error()
                    open({ type: 'restore', backup: v })
                  } catch {
                    warn(l('ملف غير صالح', 'Invalid backup'))
                  }
                }}
              />
            </label>
          )}
          {demo && (
            <details>
              <summary>{l('تجربة الأتمتة المحلية · n8n', 'Local automation · n8n')}</summary>
              <p>
                {l(
                  'ملخص رقمي تجريبي بدون أسماء أو ملاحظات. لن تُرسل أي بيانات تلقائياً.',
                  'Demo totals only. No names, notes or automatic uploads.',
                )}
              </p>
              <button
                className="soft"
                onClick={() =>
                  download('wafra-demo-summary.json', JSON.stringify(digest(b, w, m)), 'application/json')
                }
              >
                {l('تنزيل ملخص تجريبي', 'Download demo summary')}
              </button>
            </details>
          )}
          {mode !== 'cloud' && (
            <button className="danger" onClick={() => open({ type: demo ? 'reset' : 'erase' })}>
              {demo ? l('إعادة ضبط التجربة', 'Reset demo') : l('مسح السجل المحلي', 'Erase local data')}
            </button>
          )}
          {exit && (
            <>
              <Suspense fallback="…">
                <Mfa />
              </Suspense>
              <button className="wf-outline" onClick={exit}>
                {l('تسجيل الخروج', 'Sign out')}
              </button>
            </>
          )}
          <Link to="/privacy">{l('الخصوصية', 'Privacy')}</Link>
        </section>
      </div>
    </>
  )
}
