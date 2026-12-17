import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DAY_MS,
  formatDateLabel,
  formatDwellHhMm,
  formatDwellKpi,
  formatLocalTime12h,
  getDayBounds,
  toDateValue,
  todayDateValue,
} from './time';

describe('formatDwellKpi', () => {
  it('formats minutes as the design shows', () => {
    expect(formatDwellKpi(8.5)).toBe('08min 30sec');
    expect(formatDwellKpi(12)).toBe('12min 00sec');
    expect(formatDwellKpi(125.25)).toBe('125min 15sec');
  });

  it('rolls 60 seconds over into the next minute', () => {
    expect(formatDwellKpi(4.999)).toBe('05min 00sec');
  });

  it('handles zero, negative and non-finite values', () => {
    expect(formatDwellKpi(0)).toBe('00min 00sec');
    expect(formatDwellKpi(-3)).toBe('00min 00sec');
    expect(formatDwellKpi(Number.NaN)).toBe('00min 00sec');
  });
});

describe('formatDwellHhMm', () => {
  it('formats as hh:mm', () => {
    expect(formatDwellHhMm(20)).toBe('00:20');
    expect(formatDwellHhMm(75)).toBe('01:15');
    expect(formatDwellHhMm(0)).toBe('00:00');
  });

  it('shows -- when there is no dwell yet', () => {
    expect(formatDwellHhMm(null)).toBe('--');
    expect(formatDwellHhMm(undefined)).toBe('--');
  });
});

describe('formatLocalTime12h', () => {
  it('converts the API local timestamp to 12-hour time', () => {
    expect(formatLocalTime12h('17/12/2026 14:04:08')).toBe('02:04 PM');
    expect(formatLocalTime12h('17/12/2026 00:05:00')).toBe('12:05 AM');
    expect(formatLocalTime12h('17/12/2026 12:00:00')).toBe('12:00 PM');
    expect(formatLocalTime12h('17/12/2026 09:30:59')).toBe('09:30 AM');
  });

  it('shows -- for a missing exit', () => {
    expect(formatLocalTime12h(null)).toBe('--');
  });
});

describe('date values', () => {
  it('round-trips YYYY-MM-DD and formats a label', () => {
    expect(toDateValue(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(formatDateLabel('2026-12-16')).toBe('16 Dec 2026');
  });
});

describe('getDayBounds', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses midnight → now for today, compared with yesterday up to the same time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 17, 15, 30));
    const now = Date.now();
    const { current, previous, isToday } = getDayBounds('2026-12-17');

    expect(isToday).toBe(true);
    expect(current.fromUtc).toBe(new Date(2026, 11, 17).getTime());
    expect(current.toUtc).toBe(now);
    expect(previous.fromUtc).toBe(current.fromUtc - DAY_MS);
    expect(previous.toUtc).toBe(now - DAY_MS);
  });

  it('covers the whole day for a past date', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 17, 15, 30));
    const { current, previous, isToday } = getDayBounds('2026-12-10');

    expect(isToday).toBe(false);
    expect(current.fromUtc).toBe(new Date(2026, 11, 10).getTime());
    expect(current.toUtc).toBe(new Date(2026, 11, 11).getTime() - 1);
    expect(previous.toUtc - previous.fromUtc).toBe(DAY_MS - 1);
  });

  it("uses the site's midnight, not the browser's (Dubai site, browser in India)", () => {
    vi.useFakeTimers();
    // 15:30 IST = 14:00 Dubai on 17 Dec.
    vi.setSystemTime(new Date('2026-12-17T10:00:00Z'));
    const { current, isToday } = getDayBounds('2026-12-17', 'Asia/Dubai');

    expect(isToday).toBe(true);
    // Dubai midnight = 20:00 UTC the day before.
    expect(current.fromUtc).toBe(Date.parse('2026-12-16T20:00:00Z'));
  });

  it("knows a site's today can differ from the browser's (San Francisco)", () => {
    vi.useFakeTimers();
    // 00:30 IST on 18 Dec is still 11:00 on 17 Dec in San Francisco.
    vi.setSystemTime(new Date('2026-12-17T19:00:00Z'));
    expect(toDateValue(new Date())).toBe('2026-12-18');
    expect(todayDateValue('America/Los_Angeles')).toBe('2026-12-17');

    const { current, previous, isToday } = getDayBounds('2026-12-17', 'America/Los_Angeles');
    expect(isToday).toBe(true);
    expect(current.fromUtc).toBe(Date.parse('2026-12-17T08:00:00Z'));
    expect(previous.fromUtc).toBe(Date.parse('2026-12-16T08:00:00Z'));
    expect(previous.toUtc - previous.fromUtc).toBe(current.toUtc - current.fromUtc);
  });

  it('gives a 23-hour day on a daylight-saving change', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T00:00:00Z'));
    // US clocks spring forward on 8 Mar 2026.
    const { current } = getDayBounds('2026-03-08', 'America/Los_Angeles');
    expect(current.fromUtc).toBe(Date.parse('2026-03-08T08:00:00Z'));
    expect(current.toUtc + 1 - current.fromUtc).toBe(23 * 60 * 60 * 1000);
  });
});
