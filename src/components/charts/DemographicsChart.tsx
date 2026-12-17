import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../../i18n/i18nContext';
import type { DemographicsBucket, GenderCount } from '../../types/api';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { AXIS_LABEL_STYLE, AXIS_TICK, CHART_COLORS } from './chartTheme';
import { buildHourlySeries, type HourlyDatum } from './hourlySeries';

interface DemographicsProps {
  buckets: DemographicsBucket[];
  /** Latest live gender split from the socket, if any. */
  liveGender?: GenderCount | null;
  loading?: boolean;
  error?: string | null;
}

function PersonIcon({ color }: { color: string }) {
  return (
    <svg width="10" height="18" viewBox="0 0 10 18" aria-hidden="true">
      <circle cx="5" cy="2.4" r="2.2" fill={color} />
      <path d="M2 5.6h6a1 1 0 0 1 1 1v4.6H7.6V17H2.4v-5.8H1V6.6a1 1 0 0 1 1-1z" fill={color} />
    </svg>
  );
}

/** "Chart of Demographics" – donut with the male/female share. */
export function DemographicsDonut({ buckets, liveGender, loading, error }: DemographicsProps) {
  const latest = buckets[buckets.length - 1];
  const split: GenderCount | null =
    liveGender ?? (latest ? { male: latest.male, female: latest.female } : null);
  const total = split ? split.male + split.female : 0;
  const malePct = total > 0 && split ? Math.round((split.male / total) * 100) : 0;
  const femalePct = total > 0 ? 100 - malePct : 0;

  const { t } = useI18n();
  const slices = [
    { name: 'Males', value: split?.male ?? 0, color: CHART_COLORS.male },
    { name: 'Females', value: split?.female ?? 0, color: CHART_COLORS.female },
  ];

  return (
    <ChartCard
      title={t('chart.demographicsChart')}
      className="donut-card"
      loading={loading}
      error={error}
      isEmpty={total === 0}
      emptyMessage={t('chart.noDemographicsYet')}
    >
      <div className="donut-body">
        <div className="donut-wrap" role="img" dir="ltr" aria-label={t('chart.donutAria', { male: malePct, female: femalePct })}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                innerRadius="72%"
                outerRadius="100%"
                startAngle={90}
                endAngle={-270}
                paddingAngle={2}
                stroke="none"
                isAnimationActive={false}
              >
                {slices.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="donut-center">
            <span className="donut-center-label">{t('chart.totalCrowd')}</span>
            <span className="donut-center-value">100%</span>
          </div>
        </div>

        <ul className="donut-legend">
          <li>
            <PersonIcon color={CHART_COLORS.male} />
            <span>{t('chart.males', { pct: malePct })}</span>
          </li>
          <li>
            <PersonIcon color={CHART_COLORS.female} />
            <span>{t('chart.females', { pct: femalePct })}</span>
          </li>
        </ul>
      </div>
    </ChartCard>
  );
}

type AnalysisDatum = HourlyDatum<{ male: number | null; female: number | null }>;

/** "Demographics Analysis" – hourly male/female trend. */
export function DemographicsAnalysisChart({ buckets, loading, error }: DemographicsProps) {
  const { data } = buildHourlySeries<{ male: number | null; female: number | null }, DemographicsBucket>(
    buckets,
    (b) => ({ male: b.male, female: b.female }),
    () => ({ male: null, female: null }),
  );

  const { t } = useI18n();

  return (
    <ChartCard
      title={t('chart.demographicsAnalysis')}
      legend={[
        { label: t('chart.male'), color: CHART_COLORS.male },
        { label: t('chart.female'), color: CHART_COLORS.female },
      ]}
      loading={loading}
      error={error}
      isEmpty={buckets.length === 0}
      emptyMessage={t('chart.noDemographics')}
    >
      <div className="chart-canvas" dir="ltr" role="img" aria-label={t('chart.demographicsAria')}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 18 }}>
            <defs>
              <linearGradient id="maleFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.male} stopOpacity={0.14} />
                <stop offset="100%" stopColor={CHART_COLORS.male} stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="femaleFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.female} stopOpacity={0.2} />
                <stop offset="100%" stopColor={CHART_COLORS.female} stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={CHART_COLORS.grid} />
            <XAxis
              dataKey="hour"
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={{ stroke: CHART_COLORS.axis }}
              minTickGap={12}
              label={{ value: t('chart.time'), position: 'insideBottom', offset: -12, style: AXIS_LABEL_STYLE }}
            />
            <YAxis
              tick={AXIS_TICK}
              tickLine={false}
              axisLine={false}
              width={48}
              allowDecimals={false}
              label={{ value: t('chart.count'), angle: -90, position: 'insideLeft', offset: 8, style: AXIS_LABEL_STYLE }}
            />
            <Tooltip
              cursor={{ stroke: CHART_COLORS.cursor, strokeDasharray: '3 3' }}
              content={({ active, payload }) => (
                <ChartTooltip
                  active={active}
                  payload={payload?.filter((p) => p.value != null)}
                  getTitle={(datum) => (datum as AnalysisDatum).local}
                />
              )}
            />
            <Area
              type="monotone"
              dataKey="male"
              name={t('chart.male')}
              stroke={CHART_COLORS.male}
              strokeWidth={2}
              fill="url(#maleFill)"
              dot={false}
              activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="female"
              name={t('chart.female')}
              stroke={CHART_COLORS.female}
              strokeWidth={2}
              fill="url(#femaleFill)"
              dot={false}
              activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
