import type { ReactNode } from 'react';
import { useI18n } from '../../i18n/i18nContext';

export interface LegendItem {
  label: string;
  color: string;
}

interface ChartCardProps {
  title: string;
  legend?: LegendItem[];
  loading?: boolean;
  error?: string | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  className?: string;
  children: ReactNode;
}

export function ChartCard({
  title,
  legend,
  loading = false,
  error = null,
  isEmpty = false,
  emptyMessage = 'No data for this period.',
  className = '',
  children,
}: ChartCardProps) {
  const { t } = useI18n();
  return (
    <article className={`chart-card ${className}`}>
      <header className="chart-card-header">
        <h3 className="chart-card-title">{title}</h3>
        {legend && legend.length > 0 && (
          <div className="chart-legend">
            {legend.map((item) => (
              <span className="chart-legend-item" key={item.label}>
                <span
                  className="chart-legend-dot"
                  style={{ background: item.color }}
                  aria-hidden="true"
                />
                {item.label}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="chart-card-body">
        {loading ? (
          <div className="skeleton chart-skeleton" aria-busy="true" aria-label={t('common.loading', { name: title })} />
        ) : error ? (
          <div className="chart-state chart-state-error" role="alert">
            {error}
          </div>
        ) : isEmpty ? (
          <div className="chart-state">{emptyMessage}</div>
        ) : (
          children
        )}
      </div>
    </article>
  );
}
