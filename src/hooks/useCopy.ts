import { useTranslation } from 'react-i18next'
export function useCopy() {
  const { i18n } = useTranslation()
  const ar = i18n.language === 'ar'
  return { ar, l: (a: string, e: string) => (ar ? a : e), i18n }
}
