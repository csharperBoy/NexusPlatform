import type { HierarchicalEntity } from '../../api/entities';

/**
 * ساخت Map از parentId → لیست فرزندان.
 *
 * نکته: اگر parentId یک آیتم به والدی اشاره کند که در لیست نیست،
 * آیتم به‌عنوان "ریشه" (کلید null) گروه‌بندی می‌شود.
 */
export function buildChildrenMap<T extends HierarchicalEntity>(
  items: T[],
): Map<string | null, T[]> {
  const itemsMap = new Map<string, T>();
  items.forEach((it) => itemsMap.set(it.id, it));

  const childrenMap = new Map<string | null, T[]>();

  for (const item of items) {
    const parentKey =
      item.parentId && itemsMap.has(item.parentId) ? item.parentId : null;

    let bucket = childrenMap.get(parentKey);
    if (!bucket) {
      bucket = [];
      childrenMap.set(parentKey, bucket);
    }
    bucket.push(item);
  }

  return childrenMap;
}

/**
 * آیا `targetId` یک نواده‌ی `ancestorId` است؟
 * (نواده = فرزند، نوه، نتیجه، ...)
 * اگر target == ancestor هم true برمی‌گرداند.
 */
export function isDescendant<T extends HierarchicalEntity>(
  targetId: string,
  ancestorId: string,
  itemsMap: Map<string, T>,
): boolean {
  let cur: string | null | undefined = targetId;
  const guard = new Set<string>();

  while (cur) {
    if (cur === ancestorId) return true;
    if (guard.has(cur)) return false; // محافظت در برابر حلقه
    guard.add(cur);
    const node = itemsMap.get(cur);
    cur = node ? node.parentId : null;
  }
  return false;
}

/**
 * پیدا کردن ریشه‌های درخت (آیتم‌هایی که parentId ندارند یا والدشان در لیست نیست).
 */
export function findRoots<T extends HierarchicalEntity>(items: T[]): T[] {
  const ids = new Set(items.map((it) => it.id));
  return items.filter((it) => !it.parentId || !ids.has(it.parentId));
}