import type { OccupancyBucket } from '../../types/api';

export type HourlyDatum<T> = T & {
  /** Axis label, e.g. "8:00" (or "8:30" for half-hour timezones). */
  hour: string;
  /** Full site-local label for the tooltip, e.g. "17/12/2026 8:00". */
  local: string;
};

type BucketLike = Pick<OccupancyBucket, 'utc' | 'local'>;

interface ParsedLocal {
  date: string;
  hour: number;
  minute: string;
}

/** "17/12/2026 08:30:00" → { date: "17/12/2026", hour: 8, minute: "30" } */
function parseLocal(local: string): ParsedLocal | null {
  const [date, time] = local.split(' ');
  if (!date || !time) return null;
  const hour = Number(time.slice(0, 2));
  const minute = time.slice(3, 5) || '00';
  return Number.isFinite(hour) ? { date, hour, minute } : null;
}

// The API buckets by UTC hour, so sites with a half-hour offset (e.g. India,
// UTC+5:30) get buckets at hh:30. Keep the real minutes in the label.
const timeLabel = (hour: number, minute: string) => `${hour}:${minute}`;

/**
 * Maps API buckets to chart rows and pads the rest of the site-local day
 * with empty rows, so the axis runs to the end of the day and the last
 * real bucket can carry the LIVE marker.
 */
export function buildHourlySeries<T extends object, B extends BucketLike = BucketLike>(
  buckets: B[],
  pick: (bucket: B) => T,
  empty: () => T,
): { data: HourlyDatum<T>[]; liveHour: string | null } {
  const data: HourlyDatum<T>[] = buckets.map((b) => {
    const parsed = parseLocal(b.local);
    const label = parsed ? timeLabel(parsed.hour, parsed.minute) : b.local;
    return {
      ...pick(b),
      hour: label,
      local: parsed ? `${parsed.date} ${label}` : b.local,
    };
  });

  const last = buckets[buckets.length - 1];
  const lastParsed = last ? parseLocal(last.local) : null;
  if (!lastParsed) {
    return { data, liveHour: null };
  }

  const present = new Set(data.map((d) => d.hour));
  for (let h = lastParsed.hour + 1; h <= 23; h += 1) {
    const label = timeLabel(h, lastParsed.minute);
    if (present.has(label)) continue;
    data.push({
      ...empty(),
      hour: label,
      local: `${lastParsed.date} ${label}`,
    });
  }

  return { data, liveHour: timeLabel(lastParsed.hour, lastParsed.minute) };
}
