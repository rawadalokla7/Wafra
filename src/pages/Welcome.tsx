import { useCopy } from '../hooks/useCopy'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  ArrowDownLeft,
  ChartNoAxesCombined,
  Wallet,
  Target,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { Header, Foot, type ThemeProps } from '../components/Brand'
import { Scenery } from '../components/Scenery'
export function Landing(p: ThemeProps) {
  const { ar, l } = useCopy()
  return (
    <>
      <Header {...p} />
      <main className="frame">
        <section className="intro">
          <div>
            <p className="kicker">{l('إدارة الأموال الشخصية', 'Personal finance')}</p>
            <h1>{l('اعرف وين يروح مالك.', 'See where your money goes.')}</h1>
            <p>
              {l(
                'تابع مصروفك، حدّد ميزانيتك، وشوف كم بقي لهدفك. كل محافظك في مكان واحد، بالعربي والإنكليزي.',
                'Track spending, set budgets and save for your next goal. One space for all your wallets in Arabic and English.',
              )}
            </p>
            <div className="actions">
              <Link className="primary" to="/dashboard">
                {l('جرّب لوحة وفرة', 'Explore the demo')}
                {ar ? <ChevronLeft /> : <ChevronRight />}
              </Link>
              <Link className="wf-outline" to="/dashboard?mode=local">
                {l('ابدأ على جهازي', 'Start on this device')}
              </Link>
            </div>
            <small>
              {l(
                'جرّب ببيانات افتراضية، أو افتح سجلّك المحلي بلا تسجيل.',
                'No sign-up or bank connection. The demo uses sample data.',
              )}
            </small>
          </div>
          <div className="showcase">
            <div className="landcard">
              <Scenery />
              <div>
                <span>{l('محفظتي', 'My wallet')}</span>
                <strong dir="ltr">
                  18,540.00 <small>SAR</small>
                </strong>
              </div>
            </div>
            <div className="paper preview">
              <div className="line">
                <strong>{l('ملخص الشهر', 'Month at a glance')}</strong>
                <b className="pill">{l('مثال', 'Example')}</b>
              </div>
              <div className="twins">
                <div>
                  <ArrowDownLeft />
                  {l('الدخل', 'Income')}
                  <strong dir="ltr">12,500</strong>
                </div>
                <div>
                  <ArrowUpRight />
                  {l('المصروف', 'Expenses')}
                  <strong dir="ltr">7,850</strong>
                </div>
              </div>
              <div className="line">
                <span>{l('ادخار الشهر', 'Saved this month')}</span>
                <b dir="ltr">4,650 SAR</b>
              </div>
              <progress value={4650} max={12500} />
            </div>
          </div>
        </section>
        <section id="tour" className="tour">
          <h2>{l('من أول حركة لآخر الشهر', 'From the first entry to month-end')}</h2>
          <div className="trio">
            {[Wallet, ChartNoAxesCombined, Target].map((Icon, i) => (
              <div className="paper" key={i}>
                <Icon />
                <h3>
                  {[l('سجّل حركاتك', 'Record'), l('افهم الفرق', 'Compare'), l('خطّط لهدفك', 'Plan')][i]}
                </h3>
                <p>
                  {
                    [
                      l(
                        'أضف دخلاً أو مصروفاً، أو سجّل نقلاً بين محفظتين.',
                        'Log income, spending or a move between wallets.',
                      ),
                      l(
                        'قارن الفئات بين شهرين وافتح الحركات وراء كل مبلغ.',
                        'Compare two months and drill down into individual entries.',
                      ),
                      l(
                        'قسّم هدف الادخار إلى دفعات شهرية وراقب التقدّم.',
                        'Break a savings goal into monthly steps and follow your progress.',
                      ),
                    ][i]
                  }
                </p>
              </div>
            ))}
          </div>
        </section>
        <section className="paper line endcta">
          <div>
            <h2>{l('بياناتك على جهازك', 'Your device, your data')}</h2>
            <p>
              {l(
                'الوضع الشخصي يحفظ سجلك في هذا المتصفح. صدّر نسخة قبل مسح بياناته.',
                'Local mode keeps records in this browser. Export a backup before clearing it.',
              )}
            </p>
          </div>
          <Link className="primary" to="/dashboard?mode=local">
            {l('افتح سجلي', 'Open my ledger')}
          </Link>
        </section>
      </main>
      <Foot />
    </>
  )
}
export function Page({ page, ...props }: ThemeProps & { page: string }) {
  const { l } = useCopy()
  const copy: Record<string, string[]> = {
    about: [
      l('عن وفرة', 'About Wafra'),
      l(
        'وفرة مشروع مستقل من رواد خالد العقلة لتتبّع المال الشخصي. لا يفتح حسابات مصرفية ولا ينقل أموالاً.',
        'An independent personal finance project by Rawad Khaled Alokla. It does not open bank accounts or move money.',
      ),
    ],
    contact: [
      l('تواصل', 'Contact'),
      l(
        'للملاحظات والأخطاء، لا ترسل معلوماتك المالية.',
        'For feedback and bug reports, please omit financial information.',
      ),
    ],
    privacy: [
      l('الخصوصية', 'Privacy'),
      l(
        'التجربة تُحفظ في جلسة التبويب. السجل المحلي يُحفظ دون تشفير داخل هذا المتصفح، ويمكن لمن يستخدم الجهاز الوصول إليه. لا تضع كلمات سر أو أرقام بطاقات. يمكنك تصديره أو مسحه من الإعدادات. عند فتح أسعار الصرف يتصل المتصفح بمزوّد Frankfurter دون إرسال سجلك. وضع الحساب السحابي، عند تفعيله، يحفظ سجلاً مستقلاً على Supabase.',
        'The demo lives in this tab session. Local records are stored unencrypted in this browser and may be accessible to others using the device. Never enter card numbers or passwords in records. Export or erase them in Settings. Opening rates contacts Frankfurter without sending your ledger. Optional cloud mode, when enabled, saves a separate ledger in Supabase.',
      ),
    ],
    terms: [
      l('حدود الاستخدام', 'Terms'),
      l(
        'أداة لتدوين الحركات يدوياً. لا تنفّذ مدفوعات. التوقعات حسابات تقريبية. احتفظ بنسخ احتياطية مستقلة.',
        'A manual tracker. No payments are processed. Projections are estimates. Keep independent backups.',
      ),
    ],
  }
  const [title, body] = copy[page] || copy.about
  return (
    <>
      <Header {...props} />
      <main className="frame prose">
        <h1>{title}</h1>
        <p>{body}</p>
        {page === 'contact' && <a href="https://github.com/rawadalokla7/Wafra/issues">GitHub Issues ↗</a>}
      </main>
      <Foot />
    </>
  )
}
