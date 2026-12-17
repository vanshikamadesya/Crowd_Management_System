import { useCallback, useEffect, useState } from 'react';
import { getDemographics, getDwell, getFootfall, getOccupancy } from '../api/analytics';
import { getRequestErrorMessage } from '../api/client';
import {
  DemographicsAnalysisChart,
  DemographicsDonut,
} from '../components/charts/DemographicsChart';
import { OccupancyChart } from '../components/charts/OccupancyChart';
import { KpiCard, type KpiComparison } from '../components/KpiCard';
import { useDateFilter } from '../components/dateContext';
import { DatePill } from '../components/DatePill';
import { useSites } from '../components/siteContext';
import { useI18n } from '../i18n/i18nContext';
import { useLive } from '../realtime/liveContext';
import type {
  DemographicsResponse,
  DwellResponse,
  FootfallResponse,
  OccupancyResponse,
} from '../types/api';
import { buildComparison } from '../utils/kpi';
import { formatDwellKpi, getDayBounds } from '../utils/time';

interface OverviewMetricsState {
  todayFootfall: FootfallResponse | null;
  yesterdayFootfall: FootfallResponse | null;
  todayDwell: DwellResponse | null;
  yesterdayDwell: DwellResponse | null;
}

interface ChartDataState {
  occupancy: OccupancyResponse | null;
  yesterdayOccupancy: OccupancyResponse | null;
  demographics: DemographicsResponse | null;
}

export function OverviewPage() {
  const {
    sites,
    selectedSiteId,
    loading: sitesLoading,
    error: sitesError,
    reloadSites,
  } = useSites();

  const [metrics, setMetrics] = useState<OverviewMetricsState>({
    todayFootfall: null,
    yesterdayFootfall: null,
    todayDwell: null,
    yesterdayDwell: null,
  });
  const [refreshCounter, setRefreshCounter] = useState<number>(0);
  const [resolvedKey, setResolvedKey] = useState<string>('');
  // Raw errors; turned into (translated) messages when rendering.
  const [metricsFailure, setMetricsFailure] = useState<unknown>(null);
  const [chartData, setChartData] = useState<ChartDataState>({
    occupancy: null,
    yesterdayOccupancy: null,
    demographics: null,
  });
  const [chartsResolvedKey, setChartsResolvedKey] = useState<string>('');
  const [chartsFailure, setChartsFailure] = useState<unknown>(null);
  const { liveBySite } = useLive();

  const { selectedDate, isToday, timeZone } = useDateFilter();
  const { t } = useI18n();
  const requestKey = selectedSiteId ? `${selectedSiteId}:${selectedDate}:${refreshCounter}` : '';

  useEffect(() => {
    if (!selectedSiteId) return;

    let active = true;
    const { current: today, previous: yesterday } = getDayBounds(selectedDate, timeZone);

    Promise.all([
      getFootfall({ siteId: selectedSiteId, ...today }),
      getFootfall({ siteId: selectedSiteId, ...yesterday }),
      getDwell({ siteId: selectedSiteId, ...today }),
      getDwell({ siteId: selectedSiteId, ...yesterday }),
    ])
      .then(
        ([todayFootfall, yesterdayFootfall, todayDwell, yesterdayDwell]) => {
          if (!active) return;
          setMetrics({
            todayFootfall,
            yesterdayFootfall,
            todayDwell,
            yesterdayDwell,
          });
          setMetricsFailure(null);
          setResolvedKey(requestKey);
        },
      )
      .catch((err: unknown) => {
        if (!active) return;
        setMetricsFailure(err);
        setResolvedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [selectedSiteId, selectedDate, timeZone, requestKey]);

  useEffect(() => {
    if (!selectedSiteId) return;

    let active = true;
    const { current: today, previous: yesterday } = getDayBounds(selectedDate, timeZone);

    Promise.all([
      getOccupancy({ siteId: selectedSiteId, ...today }),
      getOccupancy({ siteId: selectedSiteId, ...yesterday }),
      getDemographics({ siteId: selectedSiteId, ...today }),
    ])
      .then(([occupancy, yesterdayOccupancy, demographics]) => {
        if (!active) return;
        setChartData({ occupancy, yesterdayOccupancy, demographics });
        setChartsFailure(null);
        setChartsResolvedKey(requestKey);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setChartsFailure(err);
        setChartsResolvedKey(requestKey);
      });

    return () => {
      active = false;
    };
  }, [selectedSiteId, selectedDate, timeZone, requestKey]);

  const refreshMetrics = useCallback(() => {
    setMetricsFailure(null);
    setChartsFailure(null);
    setRefreshCounter((prev) => prev + 1);
  }, []);

  const metricsError = metricsFailure
    ? getRequestErrorMessage(metricsFailure, t('overview.failedMetrics'))
    : null;
  const chartsError = chartsFailure
    ? getRequestErrorMessage(chartsFailure, t('overview.failedCharts'))
    : null;

  if (sitesError) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">{t('overview.title')}</h1>
        </div>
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
      <div>
        <div className="page-header">
          <h1 className="page-title">{t('overview.title')}</h1>
        </div>
        <div className="placeholder-panel">
          <h2>{t('sites.noneTitle')}</h2>
          <p>{t('sites.noneBody')}</p>
        </div>
      </div>
    );
  }

  const metricsLoading =
    Boolean(selectedSiteId) && resolvedKey !== requestKey;
  const chartsLoading =
    sitesLoading || (Boolean(selectedSiteId) && chartsResolvedKey !== requestKey);
  const isLoading = sitesLoading || metricsLoading;

  // Socket data only describes the present, so it is used only when today is selected.
  const live = isToday && selectedSiteId ? liveBySite[selectedSiteId] : undefined;
  const compareAgainst = isToday ? 'yesterday' : 'previousDay';
  const occupancyBuckets = chartData.occupancy?.buckets ?? [];
  const lastBucket = occupancyBuckets[occupancyBuckets.length - 1];
  const yesterdayBuckets = chartData.yesterdayOccupancy?.buckets ?? [];
  const yesterdayLastBucket = yesterdayBuckets[yesterdayBuckets.length - 1];
  // Live value from the socket; otherwise (past day, or before the first event) the latest hourly average.
  const liveOccupancy = live?.siteOccupancy ?? (lastBucket ? Math.round(lastBucket.avg) : null);
  const liveOccupancyValue = liveOccupancy != null ? liveOccupancy.toLocaleString() : '—';
  const liveComparison: KpiComparison | null =
    liveOccupancy != null && yesterdayLastBucket
      ? buildComparison(liveOccupancy, yesterdayLastBucket.avg, compareAgainst, t)
      : null;

  const footfallValue = metrics.todayFootfall
    ? metrics.todayFootfall.footfall.toLocaleString()
    : '—';
  const footfallComparison =
    metrics.todayFootfall && metrics.yesterdayFootfall
      ? buildComparison(
          metrics.todayFootfall.footfall,
          metrics.yesterdayFootfall.footfall,
          compareAgainst,
          t,
        )
      : null;

  const dwellValue = metrics.todayDwell
    ? formatDwellKpi(metrics.todayDwell.avgDwellMinutes, t)
    : '—';
  const dwellComparison =
    metrics.todayDwell && metrics.yesterdayDwell
      ? buildComparison(
          metrics.todayDwell.avgDwellMinutes,
          metrics.yesterdayDwell.avgDwellMinutes,
          compareAgainst,
          t,
        )
      : null;
  return (
    <div className="overview-page">
      <div className="page-header">
        <h1 className="page-title">{t('overview.title')}</h1>
        <DatePill />
      </div>

      {metricsError && (
        <div className="state-banner state-banner-error" role="alert">
          <div>
            <strong>{t('overview.metricsError')}</strong> {metricsError}
          </div>
          {selectedSiteId && (
            <button
              type="button"
              className="retry-btn"
              onClick={refreshMetrics}
            >
              {t('common.retry')}
            </button>
          )}
        </div>
      )}

      <section aria-labelledby="occupancy-section-title" className="dashboard-section">
        <h2 id="occupancy-section-title" className="section-title">
          {t('overview.occupancy')}
        </h2>

        <div className="kpi-grid">
          <KpiCard
            title={isToday ? t('overview.liveOccupancy') : t('overview.occupancyKpi')}
            value={liveOccupancyValue}
            comparison={liveComparison}
            loading={sitesLoading || (!live && chartsLoading)}
          />

          <KpiCard
            title={isToday ? t('overview.todaysFootfall') : t('overview.footfall')}
            value={footfallValue}
            comparison={footfallComparison}
            loading={isLoading}
            error={metricsError}
          />

          <KpiCard
            title={t('overview.avgDwell')}
            value={dwellValue}
            comparison={dwellComparison}
            loading={isLoading}
            error={metricsError}
          />
        </div>
      </section>

      {chartsError && !metricsError && (
        <div className="state-banner state-banner-error" role="alert">
          <div>
            <strong>{t('overview.chartError')}</strong> {chartsError}
          </div>
          <button type="button" className="retry-btn" onClick={refreshMetrics}>
            {t('common.retry')}
          </button>
        </div>
      )}

      <OccupancyChart
        buckets={occupancyBuckets}
        showLiveMarker={isToday}
        loading={chartsLoading}
        error={chartsError}
      />

      <section aria-labelledby="demographics-section-title" className="dashboard-section">
        <h2 id="demographics-section-title" className="section-title">
          {t('overview.demographics')}
        </h2>

        <div className="demographics-grid">
          <DemographicsDonut
            buckets={chartData.demographics?.buckets ?? []}
            liveGender={live?.genderCount ?? null}
            loading={chartsLoading}
            error={chartsError}
          />
          <DemographicsAnalysisChart
            buckets={chartData.demographics?.buckets ?? []}
            loading={chartsLoading}
            error={chartsError}
          />
        </div>
      </section>
    </div>
  );
}
