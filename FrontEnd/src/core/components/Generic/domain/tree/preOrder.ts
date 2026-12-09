/**
 * FEATURES · tree-traversal, excel-export
 * LAYER    · domain/tree
 */
import type { HierarchicalEntity } from '../../api/entities';
import { buildChildrenMap } from './hierarchy';

/**
 * برگرداندن گره‌ها به ترتیب depth-first (pre-order):
 * والد اول، سپس فرزندانش (به ترتیب sortChildren)، سپس والد بعدی.
 *
 * مناسب برای Excel export درخت — ردیف‌های والد همیشه قبل از فرزندان.
 */
export function buildPreOrderList<T extends HierarchicalEntity>(
  items: T[],
  sortChildren?: (a: T, b: T) => number,
): T[] {
  const childrenMap = buildChildrenMap(items);
  if (sortChildren) {
    childrenMap.forEach((arr) => arr.sort(sortChildren));
  }

  const result: T[] = [];
  const traverse = (parentId: string | null) => {
    const children = childrenMap.get(parentId) ?? [];
    for (const child of children) {
      result.push(child);
      traverse(child.id);
    }
  };
  traverse(null);
  return result;
}