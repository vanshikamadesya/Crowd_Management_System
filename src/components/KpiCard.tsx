import { useI18n } from '../i18n/i18nContext';

export interface KpiComparison {
  direction: 'up' | 'down' | 'neutral';
  text: string;
}

interface KpiCardProps {
  title: string;
  value: string;
  comparison?: KpiComparison | null;
  footnote?: string;
  loading?: boolean;
  error?: string | null;
}

export function KpiCard({
  title,
  value,
  comparison,
  footnote,
  loading = false,
  error = null,
}: KpiCardProps) {
  const { t } = useI18n();
  return (
    <article className="kpi-card">
      <div className="kpi-card-header">
        <span className="kpi-card-title">{title}</span>
      </div>

      {loading ? (
        <div className="kpi-skeleton-group" aria-busy="true" aria-label={t('common.loading', { name: title })}>
          <div className="skeleton skeleton-value" />
          <div className="skeleton skeleton-sub" />
        </div>
      ) : error ? (
        <div className="kpi-error-text" role="alert">
          {error}
        </div>
      ) : (
        <>
          <div className="kpi-card-value">{value}</div>
          {comparison && (
            <div className={`kpi-comparison kpi-comparison-${comparison.direction}`}>
              {comparison.direction === 'up' && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
                  <polyline points="17 6 23 6 23 12" />
                </svg>
              )}
              {comparison.direction === 'down' && (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="23 18 13.5 8.5 8.5 13.5 1 6" />
                  <polyline points="17 18 23 18 23 12" />
                </svg>
              )}
              <span>{comparison.text}</span>
            </div>
          )}
          {footnote && <div className="kpi-footnote">{footnote}</div>}
        </>
      )}
    </article>
  );
}
