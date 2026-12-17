import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { translate, useI18n } from './i18nContext';
import { I18nProvider } from './I18nProvider';
import { ar, en } from './translations';

describe('translations', () => {
  it('has an Arabic text for every English key, keeping the same placeholders', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(ar[key], key).toBeTruthy();
      expect(placeholders(ar[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('fills placeholders', () => {
    expect(translate('en', 'alerts.entered', { name: 'Ahmad' })).toBe('Ahmad Entered');
    expect(translate('ar', 'alerts.entered', { name: 'Ahmad' })).toBe('دخل Ahmad');
    expect(translate('ar', 'chart.males', { pct: 55 })).toBe('55% ذكور');
  });
});

function Probe() {
  const { t, language, setLanguage, dir } = useI18n();
  return (
    <div>
      <h1>{t('overview.title')}</h1>
      <span data-testid="state">{`${language}|${dir}`}</span>
      <button type="button" onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}>
        switch
      </button>
    </div>
  );
}

describe('I18nProvider', () => {
  it('switches language, page direction and remembers the choice', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('Overview');
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');

    await user.click(screen.getByRole('button', { name: 'switch' }));
    expect(screen.getByRole('heading')).toHaveTextContent('نظرة عامة');
    expect(screen.getByTestId('state')).toHaveTextContent('ar|rtl');
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    expect(document.documentElement).toHaveAttribute('lang', 'ar');
    expect(localStorage.getItem('cms_language')).toBe('ar');
    unmount();

    // A reload starts in Arabic.
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('نظرة عامة');
    await act(async () => {});
    expect(document.documentElement).toHaveAttribute('dir', 'rtl');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem('cms_language', 'fr');
    render(
      <I18nProvider>
        <Probe />
      </I18nProvider>,
    );
    expect(screen.getByTestId('state')).toHaveTextContent('en|ltr');
  });
});
