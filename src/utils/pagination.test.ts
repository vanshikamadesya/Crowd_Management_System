import { describe, expect, it } from 'vitest';
import { buildPageList } from './pagination';

describe('buildPageList', () => {
  it('lists every page when there are few', () => {
    expect(buildPageList(1, 1)).toEqual([1]);
    expect(buildPageList(2, 5)).toEqual([1, 2, 3, 4, 5]);
  });

  it('matches the design at the start: ‹ 1 2 3 … 5 ›', () => {
    expect(buildPageList(1, 6)).toEqual([1, 2, 3, '…', 6]);
  });

  it('keeps the current page visible in the middle and at the end', () => {
    expect(buildPageList(50, 100)).toEqual([1, '…', 49, 50, 51, '…', 100]);
    expect(buildPageList(100, 100)).toEqual([1, '…', 97, 98, 99, 100]);
  });

  it('always contains the current page, first and last', () => {
    for (let total = 1; total <= 40; total += 1) {
      for (let current = 1; current <= total; current += 1) {
        const pages = buildPageList(current, total);
        expect(pages).toContain(current);
        expect(pages[0]).toBe(1);
        expect(pages[pages.length - 1]).toBe(total);
        const numbers = pages.filter((p): p is number => p !== '…');
        expect(new Set(numbers).size).toBe(numbers.length);
      }
    }
  });
});
