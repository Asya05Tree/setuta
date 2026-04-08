import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import uk from './locales/uk';
import en from './locales/en';

const savedLang = localStorage.getItem('setuta_language') || 'uk';

i18n.use(initReactI18next).init({
  resources: { uk, en },
  lng: savedLang,
  fallbackLng: 'uk',
  interpolation: { escapeValue: false },
});

export default i18n;
