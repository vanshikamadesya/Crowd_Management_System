import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { DateFilterContext, type DateFilterValue } from '../components/dateContext';
import { I18nContext, LOCALES, translate, type Language } from '../i18n/i18nContext';
import { SiteContext, type SiteContextValue } from '../components/siteContext';
import { LiveContext, type LiveContextValue } from '../realtime/liveContext';
import type { Site } from '../types/api';

export const DUBAI_SITE: Site = {
  siteId: 'site-dxb',
  name: 'Dubai Mall',
  timezone: 'Asia/Dubai',
  country: 'UAE',
  city: 'Dubai',
  zones: [],
};

export const SFO_SITE: Site = {
  siteId: 'site-sfo',
  name: 'San Francisco International Airport',
  timezone: 'America/Los_Angeles',
  country: 'USA',
  city: 'San Francisco',
  zones: [],
};

interface Options {
  site?: Partial<SiteContextValue>;
  live?: Partial<LiveContextValue>;
  date?: Partial<DateFilterValue>;
  route?: string;
  language?: Language;
}

function i18nValue(language: Language) {
  return {
    language,
    setLanguage: () => {},
    dir: language === 'ar' ? ('rtl' as const) : ('ltr' as const),
    locale: LOCALES[language],
    t: (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
      translate(language, key, params),
  };
}

function buildValues(options: Options) {
  const site: SiteContextValue = {
    sites: [DUBAI_SITE, SFO_SITE],
    selectedSiteId: DUBAI_SITE.siteId,
    selectedSite: DUBAI_SITE,
    setSelectedSiteId: () => {},
    loading: false,
    error: null,
    reloadSites: () => {},
    ...options.site,
  };
  const live: LiveContextValue = {
    status: 'connected',
    statusMessage: null,
    liveBySite: {},
    alerts: [],
    ...options.live,
  };
  const date: DateFilterValue = {
    selectedDate: '2026-12-17',
    setSelectedDate: () => {},
    maxDate: '2026-12-17',
    isToday: true,
    timeZone: site.selectedSite?.timezone,
    ...options.date,
  };
  return { site, live, date };
}

/** Renders a page with fake site, live and date contexts (no network). */
export function renderWithProviders(ui: ReactElement, options: Options = {}) {
  const wrap = (node: ReactElement, opts: Options) => {
    const { site, live, date } = buildValues(opts);
    return (
      <I18nContext.Provider value={i18nValue(opts.language ?? 'en')}>
        <MemoryRouter initialEntries={[options.route ?? '/']}>
          <SiteContext.Provider value={site}>
            <LiveContext.Provider value={live}>
              <DateFilterContext.Provider value={date}>{node}</DateFilterContext.Provider>
            </LiveContext.Provider>
          </SiteContext.Provider>
        </MemoryRouter>
      </I18nContext.Provider>
    );
  };

  const result = render(wrap(ui, options));
  return {
    ...result,
    /** Re-render the same tree with different context values. */
    rerenderWith: (next: ReactElement, nextOptions: Options = options) =>
      result.rerender(wrap(next, nextOptions)),
  };
}
