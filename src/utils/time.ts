import { translate, type Translate } from '../i18n/i18nContext';

export const DAY_MS = 24 * 60 * 60 * 1000;

export interface TimeRange {
  fromUtc: number;
  toUtc: number;
}

/** Offset (ms) of a timezone from UTC at a given instant. */
function timeZoneOffsetMs(ts: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(ts);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  const wallClockAsUtc = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    get('hour'),
    get('minute'),
    get('second'),
  );
  return wallClockAsUtc - Math.floor(ts / 1000) * 1000;
}

function parseDateParts(value: string): [number, number, number] {
  const [y, m, d] = value.split('-').map(Number);
  return [y, (m ?? 1) - 1, d ?? 1];
}

/** "YYYY-MM-DD" → epoch of that day's midnight in the timezone (browser local if none). */
function startOfDay(value: string, timeZone?: string): number {
  const [y, m, d] = parseDateParts(value);
  if (!timeZone) {
    return new Date(y, m, d).getTime();
  }
  try {
    const guess = Date.UTC(y, m, d);
    // Two passes so days where the offset changes (DST) land on the right instant.
    const first = guess - timeZoneOffsetMs(guess, timeZone);
    return guess - timeZoneOffsetMs(first, timeZone);
  } catch {
    return new Date(y, m, d).getTime();
  }
}

function shiftDateValue(value: string, days: number): string {
  const [y, m, d] = parseDateParts(value);
  const shifted = new Date(Date.UTC(y, m, d + days));
  return shifted.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" for a date in the browser's local time. */
export function toDateValue(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Today's date as "YYYY-MM-DD" in the timezone (browser local if none). */
export function todayDateValue(timeZone?: string, now: number = Date.now()): string {
  if (timeZone) {
    try {
      // en-CA formats as YYYY-MM-DD.
      return new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(now);
    } catch {
      // fall through to local time
    }
  }
  return toDateValue(new Date(now));
}

/** "2026-12-16" → "16 Dec 2026" (or the given locale's equivalent). */
export function formatDateLabel(value: string, locale = 'en-GB'): string {
  const [y, m, d] = parseDateParts(value);
  return new Date(y, m, d).toLocaleDateString(locale, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Range for the selected day, in the site's timezone, and the matching window
 * one day earlier. Today runs from the site's midnight to now (compared with
 * yesterday up to the same time); a past day covers the whole day (compared
 * with the whole day before).
 */
export function getDayBounds(
  dateValue: string,
  timeZone?: string,
): { current: TimeRange; previous: TimeRange; isToday: boolean } {
  const now = Date.now();
  const isToday = dateValue >= todayDateValue(timeZone, now);
  const start = startOfDay(dateValue, timeZone);
  const previousStart = startOfDay(shiftDateValue(dateValue, -1), timeZone);

  if (isToday) {
    return {
      current: { fromUtc: start, toUtc: now },
      previous: { fromUtc: previousStart, toUtc: previousStart + (now - start) },
      isToday,
    };
  }

  const end = startOfDay(shiftDateValue(dateValue, 1), timeZone) - 1;
  return {
    current: { fromUtc: start, toUtc: end },
    previous: { fromUtc: previousStart, toUtc: start - 1 },
    isToday,
  };
}

const english: Translate = (key, params) => translate('en', key, params);

/** KPI format from the design: 8.5 → "08min 30sec". */
export function formatDwellKpi(minutes: number, t: Translate = english): string {
  let wholeMinutes = 0;
  let seconds = 0;
  if (Number.isFinite(minutes) && minutes > 0) {
    wholeMinutes = Math.floor(minutes);
    seconds = Math.round((minutes - wholeMinutes) * 60);
    if (seconds === 60) {
      wholeMinutes += 1;
      seconds = 0;
    }
  }
  return t('dwell.kpi', {
    min: String(wholeMinutes).padStart(2, '0'),
    sec: String(seconds).padStart(2, '0'),
  });
}

/** Table format from the design: 20 → "00:20", 75 → "01:15" (hh:mm). */
export function formatDwellHhMm(minutes: number | null | undefined): string {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) {
    return '--';
  }
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** "17/12/2026 14:04:08" (site-local from the API) → "02:04 PM". */
export function formatLocalTime12h(local: string | null | undefined, t: Translate = english): string {
  if (!local) return '--';
  const time = local.split(' ')[1];
  if (!time) return local;
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  if (!Number.isFinite(h) || mStr === undefined) return local;
  const suffix = t(h >= 12 ? 'time.pm' : 'time.am');
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${mStr} ${suffix}`;
}
