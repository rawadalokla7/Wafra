import { pref } from '../lib/storage'
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { resources } from './locales'

i18n.use(initReactI18next).init({
  resources,
  lng: pref('lang') === 'en' ? 'en' : 'ar',
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
})

export default i18n
