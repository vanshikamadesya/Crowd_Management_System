interface TooltipRow {
  name?: string | number;
  value?: number | string | ReadonlyArray<number | string>;
  color?: string;
  dataKey?: unknown;
  payload?: unknown;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<TooltipRow>;
  /** Builds the heading from the hovered datum. */
  getTitle: (datum: unknown) => string;
  formatValue?: (value: number) => string;
}

export function ChartTooltip({
  active,
  payload,
  getTitle,
  formatValue = (v) => v.toLocaleString(undefined, { maximumFractionDigits: 1 }),
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const title = getTitle(payload[0]?.payload);

  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{title}</div>
      {payload.map((row) => (
        <div className="chart-tooltip-row" key={String(row.dataKey ?? row.name)}>
          <span className="chart-tooltip-swatch" style={{ background: row.color }} aria-hidden="true" />
          <span className="chart-tooltip-name">{row.name}</span>
          <span className="chart-tooltip-value">
            {typeof row.value === 'number' ? formatValue(row.value) : String(row.value ?? '—')}
          </span>
        </div>
      ))}
    </div>
  );
}
