import { createContext, useContext } from 'react';
import { ar, en, type TranslationKey } from './translations';

export type Language = 'en' | 'ar';

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: TranslationKey, params?: TranslateParams) => string;

const DICTIONARIES = { en, ar } as const;

/** Intl locale per language. Arabic keeps Latin digits, as on the design. */
export const LOCALES: Record<Language, string> = {
  en: 'en-GB',
  ar: 'ar-u-nu-latn',
};

export function translate(language: Language, key: TranslationKey, params?: TranslateParams): string {
  const template = DICTIONARIES[language][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in params ? String(params[name]) : match,
  );
}

export interface I18nValue {
  language: Language;
  setLanguage: (language: Language) => void;
  dir: 'ltr' | 'rtl';
  locale: string;
  t: Translate;
}

const englishValue: I18nValue = {
  language: 'en',
  setLanguage: () => {},
  dir: 'ltr',
  locale: LOCALES.en,
  t: (key, params) => translate('en', key, params),
};

// Defaults to English so components also work outside the provider (e.g. in tests).
export const I18nContext = createContext<I18nValue>(englishValue);

export function useI18n(): I18nValue {
  return useContext(I18nContext);
}
