import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { I18nContext, LOCALES, translate, type Language } from './i18nContext';
import type { TranslationKey } from './translations';

const STORAGE_KEY = 'cms_language';

function readStoredLanguage(): Language {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(readStoredLanguage);
  const dir: 'ltr' | 'rtl' = language === 'ar' ? 'rtl' : 'ltr';

  // Keep the document's language and direction in step, so the whole page flips to RTL.
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = dir;
  }, [language, dir]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage unavailable: keep the choice for this session only
    }
  }, []);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      dir,
      locale: LOCALES[language],
      t: (key: TranslationKey, params?: Record<string, string | number>) =>
        translate(language, key, params),
    }),
    [language, setLanguage, dir],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
