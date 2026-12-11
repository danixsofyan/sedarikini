export type PageItem = number | 'gap'

/**
 * First, last, and the pages next to the current one. A cut run becomes a gap, unless it
 * hides a single page, which is then shown instead.
 */
export function pageItems(page: number, pages: number): PageItem[] {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b)
  const items: PageItem[] = []
  for (const n of shown) {
    const previous = items.at(-1)
    if (typeof previous === 'number' && n - previous === 2) items.push(previous + 1)
    else if (typeof previous === 'number' && n - previous > 2) items.push('gap')
    items.push(n)
  }
  return items
}
