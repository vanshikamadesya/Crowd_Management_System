import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useI18n } from '../../i18n/i18nContext';
import type { OccupancyBucket } from '../../types/api';
import { ChartCard } from './ChartCard';
import { ChartTooltip } from './ChartTooltip';
import { AXIS_LABEL_STYLE, AXIS_TICK, CHART_COLORS } from './chartTheme';
import { buildHourlySeries, type HourlyDatum } from './hourlySeries';

interface OccupancyChartProps {
  buckets: OccupancyBucket[];
  /** Draw the LIVE marker at the latest hour (today only). */
  showLiveMarker?: boolean;
  loading?: boolean;
  error?: string | null;
}

type OccupancyDatum = HourlyDatum<{ avg: number | null }>;

interface LiveLabelProps {
  viewBox?: { x?: number; y?: number };
}

function LiveMarkerLabel({ viewBox }: LiveLabelProps) {
  const x = viewBox?.x ?? 0;
  const y = viewBox?.y ?? 0;
  return (
    <g>
      <rect x={x - 7} y={y - 2} width={14} height={30} rx={3} fill={CHART_COLORS.live} />
      <text
        x={x}
        y={y + 13}
        fill="#ffffff"
        fontSize={8}
        fontWeight={700}
        textAnchor="middle"
        dominantBaseline="central"
        transform={`rotate(-90 ${x} ${y + 13})`}
      >
        LIVE
      </text>
    </g>
  );
}

export function OccupancyChart({
  buckets,
  showLiveMarker = true,
  loading,
  error,
}: OccupancyChartProps) {
  const { data, liveHour } = buildHourlySeries<{ avg: number | null }, OccupancyBucket>(
    buckets,
    (b) => ({ avg: b.avg }),
    () => ({ avg: null }),
  );

  const { t } = useI18n();

  return (
    <ChartCard
      title={t('chart.overallOccupancy')}
      legend={[{ label: t('chart.occupancy'), color: CHART_COLORS.occupancy }]}
      loading={loading}
      error={error}
      isEmpty={buckets.length === 0}
      emptyMessage={t('chart.noOccupancy')}
    >
      <div className="chart-canvas" dir="ltr" role="img" aria-label={t('chart.occupancyAria')}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 18 }}>
            <defs>
              <linearGradient id="occupancyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART_COLORS.occupancy} stopOpacity={0.18} />
                <stop offset="100%" stopColor={CHART_COLORS.occupancy} stopOpacity={0.03} />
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
                  getTitle={(datum) => (datum as OccupancyDatum).local}
                />
              )}
            />
            <Area
              type="monotone"
              dataKey="avg"
              name={t('chart.occupancy')}
              stroke={CHART_COLORS.occupancy}
              strokeWidth={2}
              fill="url(#occupancyFill)"
              dot={false}
              activeDot={{ r: 4, stroke: '#ffffff', strokeWidth: 2 }}
              connectNulls={false}
              isAnimationActive={false}
            />
            {showLiveMarker && liveHour && (
              <ReferenceLine
                x={liveHour}
                stroke={CHART_COLORS.live}
                strokeDasharray="3 3"
                strokeWidth={1.5}
                label={<LiveMarkerLabel />}
              />
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}
