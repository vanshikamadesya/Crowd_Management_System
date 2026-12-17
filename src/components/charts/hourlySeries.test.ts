import { describe, expect, it } from 'vitest';
import { buildHourlySeries } from './hourlySeries';

const bucket = (local: string, avg: number) => ({ utc: 0, local, avg });

describe('buildHourlySeries', () => {
  it('labels buckets by hour and pads to the end of the day with empty rows', () => {
    const { data, liveHour } = buildHourlySeries(
      [bucket('17/12/2026 08:00:00', 10), bucket('17/12/2026 09:00:00', 12)],
      (b) => ({ avg: b.avg as number | null }),
      () => ({ avg: null }),
    );

    expect(liveHour).toBe('9:00');
    expect(data[0]).toMatchObject({ hour: '8:00', local: '17/12/2026 8:00', avg: 10 });
    expect(data.at(-1)).toMatchObject({ hour: '23:00', avg: null });
    expect(data).toHaveLength(2 + 14);
  });

  it('returns nothing to mark when there are no buckets', () => {
    const { data, liveHour } = buildHourlySeries([], () => ({}), () => ({}));
    expect(data).toEqual([]);
    expect(liveHour).toBeNull();
  });

  it('never produces duplicate hour labels', () => {
    // A range that starts the previous evening (site-local), as happens when the
    // browser's midnight is not the site's midnight.
    const buckets = [
      bucket('16/12/2026 22:00:00', 1),
      bucket('16/12/2026 23:00:00', 1),
      bucket('17/12/2026 00:00:00', 1),
      bucket('17/12/2026 01:00:00', 1),
    ];
    const { data } = buildHourlySeries(buckets, (b) => ({ avg: b.avg as number | null }), () => ({ avg: null }));
    const hours = data.map((d) => d.hour);
    expect(new Set(hours).size).toBe(hours.length);
  });

  it('keeps half-hour labels for UTC+5:30 sites, as the API returns them', () => {
    const { data, liveHour } = buildHourlySeries(
      [
        bucket('16/12/2026 23:30:00', 107),
        bucket('17/12/2026 00:30:00', 115),
        bucket('17/12/2026 19:30:00', 110),
      ],
      (b) => ({ avg: b.avg as number | null }),
      () => ({ avg: null }),
    );
    expect(data.map((d) => d.hour).slice(0, 3)).toEqual(['23:30', '0:30', '19:30']);
    expect(liveHour).toBe('19:30');
    // Padding continues on the half hour and does not repeat 23:30.
    expect(data.slice(3).map((d) => d.hour)).toEqual(['20:30', '21:30', '22:30']);
  });
});
