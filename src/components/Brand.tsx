import { useCopy } from '../hooks/useCopy'
import { Link } from 'react-router-dom'
import { Moon, Sun } from 'lucide-react'
export type ThemeProps = { dark: boolean; onToggleDark: () => void }

export function Brand() {
  const { l } = useCopy()
  return (
    <Link className="brand" to="/">
      <img src={import.meta.env.BASE_URL + 'mark.svg'} alt="" width="42" height="42" />
      {l('وفرة', 'Wafra')}
    </Link>
  )
}
export function Theme({ dark, onToggleDark }: ThemeProps) {
  const { l, ar, i18n } = useCopy()
  return (
    <>
      <button className="iconbtn" aria-label={l('تبديل المظهر', 'Switch theme')} onClick={onToggleDark}>
        {dark ? <Sun /> : <Moon />}
      </button>
      <button className="iconbtn" onClick={() => i18n.changeLanguage(ar ? 'en' : 'ar')}>
        {ar ? 'EN' : 'ع'}
      </button>
    </>
  )
}
export function Header(p: ThemeProps) {
  const { l } = useCopy()
  return (
    <header className="sitehead frame">
      <Brand />
      <nav>
        <a href={import.meta.env.BASE_URL + '#tour'}>{l('جولة في وفرة', 'Tour')}</a>
        <Link to="/privacy">{l('الخصوصية', 'Privacy')}</Link>
      </nav>
      <div className="tools">
        <Theme {...p} />
        {import.meta.env.VITE_ENABLE_CLOUD === 'true' && (
          <Link to="/login" className="soft">
            {l('دخول', 'Sign in')}
          </Link>
        )}
      </div>
    </header>
  )
}
export function Foot() {
  const { l } = useCopy()
  return (
    <footer className="frame foot">
      <Brand />
      <Link to="/about">{l('عن وفرة', 'About')}</Link>
      <Link to="/contact">{l('تواصل', 'Contact')}</Link>
      <Link to="/privacy">{l('الخصوصية', 'Privacy')}</Link>
      <Link to="/terms">{l('الشروط', 'Terms')}</Link>
    </footer>
  )
}
