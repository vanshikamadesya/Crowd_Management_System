import type { KpiComparison } from '../components/KpiCard';
import { translate, type Translate } from '../i18n/i18nContext';

const english: Translate = (key, params) => translate('en', key, params);

/**
 * "10.0% More than yesterday" style comparison for a KPI card.
 * `against` picks the wording for the baseline; `t` translates (English by default).
 */
export function buildComparison(
  current: number,
  previous: number,
  against: 'yesterday' | 'previousDay' = 'yesterday',
  t: Translate = english,
): KpiComparison {
  const label = t(against === 'yesterday' ? 'compare.yesterday' : 'compare.previousDay');

  if (previous <= 0) {
    if (current > 0) {
      return { direction: 'up', text: t('compare.newActivity', { label }) };
    }
    return { direction: 'neutral', text: t('compare.zero', { label }) };
  }

  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.abs(pct).toFixed(1);

  if (pct > 0.05) {
    return { direction: 'up', text: t('compare.more', { pct: rounded, label }) };
  }
  if (pct < -0.05) {
    return { direction: 'down', text: t('compare.less', { pct: rounded, label }) };
  }
  return { direction: 'neutral', text: t('compare.same', { label }) };
}
