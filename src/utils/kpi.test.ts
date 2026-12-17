import { describe, expect, it } from 'vitest';
import { translate } from '../i18n/i18nContext';
import { buildComparison } from './kpi';

describe('buildComparison', () => {
  it('reports increases and decreases with one decimal', () => {
    expect(buildComparison(110, 100)).toEqual({ direction: 'up', text: '10.0% More than yesterday' });
    expect(buildComparison(90, 100)).toEqual({ direction: 'down', text: '10.0% Less than yesterday' });
  });

  it('treats tiny changes as the same', () => {
    expect(buildComparison(100.01, 100).direction).toBe('neutral');
  });

  it('handles a zero baseline without dividing by zero', () => {
    expect(buildComparison(5, 0)).toEqual({ direction: 'up', text: 'New activity vs yesterday' });
    expect(buildComparison(0, 0)).toEqual({ direction: 'neutral', text: '0% vs yesterday' });
  });

  it('compares against the previous day for past dates', () => {
    expect(buildComparison(50, 100, 'previousDay').text).toBe('50.0% Less than previous day');
  });

  it('translates to Arabic', () => {
    const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
      translate('ar', key, params);
    expect(buildComparison(110, 100, 'yesterday', t).text).toBe('10.0% أكثر من الأمس');
    expect(buildComparison(90, 100, 'previousDay', t).text).toBe('10.0% أقل من اليوم السابق');
  });
});
