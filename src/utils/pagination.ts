/** Page numbers with ellipses, e.g. [1, 2, 3, '…', 5]. */
export function buildPageList(current: number, total: number): Array<number | '…'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | '…'> = [];
  const start = Math.max(1, Math.min(current - 1, total - 3));
  const end = Math.min(total - 1, start + 2);
  if (start > 1) pages.push(1);
  if (start > 2) pages.push('…');
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < total - 1) pages.push('…');
  pages.push(total);
  return pages;
}
