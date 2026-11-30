import type { HierarchicalEntity } from '../../api/entities';
import { buildChildrenMap } from './hierarchy';

export interface DepthInfo {
  /** depth هر گره (ریشه = 0) */
  depth: Map<string, number>;
  /** ارتفاع زیردرخت هر گره (برگ = 0) */
  height: Map<string, number>;
}

/**
 * محاسبه‌ی عمق و ارتفاع برای کل درخت.
 *
 * اگر `maxDepth` null/undefined باشد، null برمی‌گرداند
 * (یعنی "بدون محدودیت" — هزینه‌ای پرداخت نمی‌شود).
 */
export function computeDepthInfo<T extends HierarchicalEntity>(
  items: T[],
  maxDepth?: number | null,
): DepthInfo | null {
  if (maxDepth == null) return null;

  const childrenMap = buildChildrenMap(items);
  const depth = new Map<string, number>();
  const height = new Map<string, number>();

  const visit = (item: T, d: number): number => {
    depth.set(item.id, d);
    const kids = childrenMap.get(item.id) ?? [];
    let h = 0;
    for (const k of kids) {
      const kh = visit(k, d + 1);
      if (kh + 1 > h) h = kh + 1;
    }
    height.set(item.id, h);
    return h;
  };

  const roots = childrenMap.get(null) ?? [];
  roots.forEach((r) => visit(r, 0));

  return { depth, height };
}

/**
 * آیا گره‌ای که در این عمق قرار دارد می‌تواند فرزند بگیرد؟
 *
 * مثال با maxDepth=3 (ریشه + فرزند + نوه):
 *   depth 0 → فرزند می‌شود 1 → 1 < 3 → ✅
 *   depth 1 → فرزند می‌شود 2 → 2 < 3 → ✅
 *   depth 2 → فرزند می‌شود 3 → 3 < 3 → ❌
 */
export function canPlaceChildAt(
  nodeDepth: number,
  maxDepth?: number | null,
): boolean {
  if (maxDepth == null) return true;
  return nodeDepth + 1 < maxDepth;
}

/**
 * آیا زیردرختی با ارتفاع `subtreeHeight` می‌تواند در عمق `newDepth` قرار بگیرد؟
 *
 * عمیق‌ترین نواده در `newDepth + subtreeHeight` قرار می‌گیرد.
 * مجاز است اگر این مقدار < maxDepth باشد.
 */
export function canPlaceSubtreeAt(
  newDepth: number,
  subtreeHeight: number,
  maxDepth?: number | null,
): boolean {
  if (maxDepth == null) return true;
  return newDepth + subtreeHeight < maxDepth;
}