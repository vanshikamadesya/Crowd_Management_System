/** Chart colours taken from the Figma design (teal family). */
export const CHART_COLORS = {
  occupancy: '#2a9d97',
  male: '#2a9d97',
  female: '#9dd5d1',
  live: '#d92d20',
  grid: '#eef0f3',
  axis: '#e5e7eb',
  tick: '#6b7280',
  cursor: '#9ca3af',
} as const;

export const AXIS_TICK = { fill: CHART_COLORS.tick, fontSize: 11 };

export const AXIS_LABEL_STYLE = { fill: CHART_COLORS.tick, fontSize: 11 };
