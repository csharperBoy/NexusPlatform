import type { HierarchicalEntity } from '../../api/entities';

export interface TopologicalResult {
  /** ترتیب خطی: والد قبل از فرزند */
  order: string[];
  /** لایه‌به‌لایه: هر آرایه شامل گره‌هایی که می‌توانند هم‌زمان ساخته شوند */
  layers: string[][];
}

/**
 * مرتب‌سازی توپولوژیک گره‌های جدید.
 *
 * والدین همیشه قبل از فرزندان قرار می‌گیرند — این برای batchCreate حیاتی است
 * چون بک‌اند در حلقه، parentIdهای tempId را با map resolve می‌کند.
 *
 * اگر حلقه‌ای تشخیص داده شود (نباید در UI اتفاق بیفتد ولی defensive)،
 * گره‌های گرفتار در لایه‌ی آخر dump می‌شوند تا بک‌اند تصمیم نهایی را بگیرد.
 */
export function sortByDependency<T extends HierarchicalEntity>(
  items: T[],
  idsToSort: Set<string>,
): TopologicalResult {
  const itemsMap = new Map<string, T>();
  items.forEach((it) => itemsMap.set(it.id, it));

  const layers: string[][] = [];
  const remaining = new Set(idsToSort);
  const resolved = new Set<string>();

  // سقف تکرار برای جلوگیری از حلقه‌ی بی‌نهایت
  const maxIter = idsToSort.size + 1;
  let iter = 0;

  while (remaining.size > 0 && iter++ < maxIter) {
    const currentLayer: string[] = [];

    for (const id of Array.from(remaining)) {
      const item = itemsMap.get(id);
      if (!item) {
        // گره ناموجود — حذف کنیم
        remaining.delete(id);
        continue;
      }

      const pid = item.parentId;

      // اگر والد در idsToSort هست و هنوز ساخته نشده، منتظر بمان
      if (pid && idsToSort.has(pid) && !resolved.has(pid) && remaining.has(pid)) {
        continue;
      }

      currentLayer.push(id);
    }

    if (currentLayer.length === 0) {
      // حلقه: همه‌ی باقی‌مانده را در یک لایه dump کن
      currentLayer.push(...Array.from(remaining));
    }

    layers.push(currentLayer);
    for (const id of currentLayer) {
      remaining.delete(id);
      resolved.add(id);
    }
  }

  return { order: layers.flat(), layers };
}