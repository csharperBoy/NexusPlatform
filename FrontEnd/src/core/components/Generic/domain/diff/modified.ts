import type { BaseEntity } from '../../api/entities';

export type ItemComparator<T> = (current: T, initial: T) => boolean;

/**
 * تشخیص ID آیتم‌های تغییریافته.
 *
 * - آیتم‌های موجود در `newIds` نادیده گرفته می‌شوند (چون "جدید" حساب می‌شوند، نه "تغییر یافته").
 * - اگر آیتمی در `initialItems` نباشد، نادیده گرفته می‌شود.
 * - مقایسه: `isItemModified` اگر داده شده باشد، در غیر این صورت JSON.stringify.
 *
 * @param items         لیست فعلی
 * @param initialItems  لیست اولیه (بازگشتی از سرور)
 * @param newIds        آیتم‌های جدید (در state جدید ولی نه در initial)
 * @param isItemModified مقایسه‌گر سفارشی (اختیاری)
 * @returns Set از ID آیتم‌های تغییریافته
 */
export function computeModifiedIds<T extends BaseEntity>(
  items: T[],
  initialItems: T[],
  newIds: Set<string>,
  isItemModified?: ItemComparator<T>,
): Set<string> {
  const initialMap = new Map<string, T>();
  initialItems.forEach((it) => initialMap.set(it.id, it));

  const modified = new Set<string>();

  for (const item of items) {
    const id = item.id;
    if (newIds.has(id)) continue;

    const init = initialMap.get(id);
    if (!init) continue;

    const changed = isItemModified
      ? isItemModified(item, init)
      : JSON.stringify(item) !== JSON.stringify(init);

    if (changed) modified.add(id);
  }

  return modified;
}

/**
 * آیا تغییری وجود دارد؟ (شامل new + modified + deleted)
 */
export function computeHasChanges(
  modifiedIds: Set<string>,
  newItemIds: Set<string>,
  deletedIds: Set<string> = new Set(),
): boolean {
  return modifiedIds.size > 0 || newItemIds.size > 0 || deletedIds.size > 0;
}

/**
 * تعداد کل تغییرات.
 */
export function countChanges(
  modifiedIds: Set<string>,
  newItemIds: Set<string>,
  deletedIds: Set<string> = new Set(),
): number {
  return modifiedIds.size + newItemIds.size + deletedIds.size;
}