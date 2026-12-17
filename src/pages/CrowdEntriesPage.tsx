import { useCallback, useEffect, useState } from 'react';
import { getEntryExit } from '../api/analytics';
import { getRequestErrorMessage } from '../api/client';
import { useSites } from '../components/siteContext';
import { useI18n, type Translate } from '../i18n/i18nContext';
import { useDateFilter } from '../components/dateContext';
import { DatePill } from '../components/DatePill';
import type { EntryExitResponse } from '../types/api';
import { buildPageList } from '../utils/pagination';
import { formatDwellHhMm, formatLocalTime12h, getDayBounds } from '../utils/time';

const PAGE_SIZE = 10;
const COLUMN_COUNT = 5;

function formatGender(value: string | undefined, t: Translate): string {
  if (!value) return '--';
  const key = value.toLowerCase();
  if (key === 'male') return t('gender.male');
  if (key === 'female') return t('gender.female');
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function CrowdEntriesPage() {
  const {
    sites,
    selectedSiteId,
    loading: sitesLoading,
    error: sitesError,
    reloadSites,
  } = useSites();
  const { selectedDate, isToday, timeZone } = useDateFilter();
  const { t, dir } = useI18n();

  // Page is remembered per site + date, so changing either goes back to page 1.
  const filterKey = `${selectedSiteId}|${selectedDate}`;
  const [pageState, setPageState] = useState<{ key: string; page: number }>({
    key: '',
    page: 1,
  });
  const pageNumber = pageState.key === filterKey ? pageState.page : 1;

  const [retryCounter, setRetryCounter] = useState(0);
  const [data, setData] = useState<EntryExitResponse | null>(null);
  // Raw error; turned into a (translated) message when rendering.
  const [failure, setFailure] = useState<unknown>(null);
  const [resolvedKey, setResolvedKey] = useState('');

  const requestKey = selectedSiteId ? `${filterKey}|${pageNumber}|${retryCounter}` : '';

  useEffect(() => {
    if (!selectedSiteId) return;

    let active = true;
    const { current } = getDayBounds(selectedDate, timeZone);

    getEntryExit({ siteId: selectedSiteId, ...current, pageSize: PAGE_SIZE, pageNumber })
      .then((response) => {
        if (!active) return;
        setData(response);
        setFailure(null);
        setResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setFailure(err);
        setResolvedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [selectedSiteId, selectedDate, timeZone, pageNumber, requestKey]);

  const goToPage = useCallback(
    (page: number) => setPageState({ key: filterKey, page }),
    [filterKey],
  );

  const retry = useCallback(() => {
    setFailure(null);
    setRetryCounter((c) => c + 1);
  }, []);

  const error = failure ? getRequestErrorMessage(failure, t('entries.failed')) : null;

  const header = (
    <div className="page-header">
      <h1 className="page-title">{t('entries.title')}</h1>
      <DatePill />
    </div>
  );

  if (sitesError) {
    return (
      <div className="entries-page">
        {header}
        <div className="state-banner state-banner-error" role="alert">
          <div>
            <strong>{t('sites.unableToLoad')}</strong> {sitesError}
          </div>
          <button type="button" className="retry-btn" onClick={reloadSites}>
            {t('common.retry')}
          </button>
        </div>
      </div>
    );
  }

  if (!sitesLoading && sites.length === 0) {
    return (
      <div className="entries-page">
        {header}
        <div className="placeholder-panel">
          <h2>{t('sites.noneTitle')}</h2>
          <p>{t('sites.noneBody')}</p>
        </div>
      </div>
    );
  }

  const loading = sitesLoading || (Boolean(selectedSiteId) && resolvedKey !== requestKey);
  const records = data?.records ?? [];
  const totalPages = Math.max(1, data?.totalPages ?? 1);

  return (
    <div className="entries-page">
      {header}

      {error && (
        <div className="state-banner state-banner-error" role="alert">
          <div>
            <strong>{t('entries.error')}</strong> {error}
          </div>
          <button type="button" className="retry-btn" onClick={retry}>
            {t('common.retry')}
          </button>
        </div>
      )}

      <section className="table-card" aria-busy={loading}>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">{t('entries.name')}</th>
                <th scope="col">{t('entries.sex')}</th>
                <th scope="col">{t('entries.entry')}</th>
                <th scope="col">{t('entries.exit')}</th>
                <th scope="col">{t('entries.dwell')}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <tr key={`skeleton-${i}`} className="skeleton-row">
                    {Array.from({ length: COLUMN_COUNT }, (__, j) => (
                      <td key={j}>
                        <div className="skeleton skeleton-cell" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="table-empty">
                    {error
                      ? t('entries.notLoaded')
                      : t(isToday ? 'entries.noneToday' : 'entries.noneOnDate')}
                  </td>
                </tr>
              ) : (
                records.map((record) => (
                  <tr key={`${record.personId}-${record.entryUtc}`}>
                    <td>
                      <div className="person-cell">
                        <span className="person-avatar" aria-hidden="true">
                          {record.personName.charAt(0).toUpperCase()}
                        </span>
                        <span className="person-name">{record.personName}</span>
                      </div>
                    </td>
                    <td>{formatGender(record.gender, t)}</td>
                    <td>{formatLocalTime12h(record.entryLocal, t)}</td>
                    <td>{formatLocalTime12h(record.exitLocal, t)}</td>
                    <td>{formatDwellHhMm(record.dwellMinutes)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {totalPages > 1 && (
        <nav className="pagination" aria-label={t('pagination.label')}>
          <button
            type="button"
            className="page-btn page-arrow"
            onClick={() => goToPage(pageNumber - 1)}
            disabled={loading || pageNumber <= 1}
            aria-label={t('pagination.previous')}
          >
            {dir === 'rtl' ? '›' : '‹'}
          </button>
          {buildPageList(pageNumber, totalPages).map((p, i) =>
            p === '…' ? (
              <span key={`gap-${i}`} className="page-gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                className={`page-btn ${p === pageNumber ? 'active' : ''}`}
                onClick={() => goToPage(p)}
                disabled={loading}
                aria-current={p === pageNumber ? 'page' : undefined}
              >
                {p}
              </button>
            ),
          )}
          <button
            type="button"
            className="page-btn page-arrow"
            onClick={() => goToPage(pageNumber + 1)}
            disabled={loading || pageNumber >= totalPages}
            aria-label={t('pagination.next')}
          >
            {dir === 'rtl' ? '‹' : '›'}
          </button>
        </nav>
      )}
    </div>
  );
}
