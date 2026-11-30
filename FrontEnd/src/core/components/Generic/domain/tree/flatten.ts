import type { HierarchicalEntity } from '../../api/entities';
import { buildChildrenMap } from './hierarchy';

export interface FlattenedNode<T extends HierarchicalEntity> {
  node: T;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
  isModified: boolean;
  isSelected: boolean;
  isDragging: boolean;
  isDragOver: boolean;
  isNew: boolean;
  /** آیا با فیلتر فعلی مطابقت دارد؟ (اگر فیلتری فعال نباشد، همیشه true) */
  matchesSearch: boolean;
  /** آیا این گره اجازه دارد فرزند بگیرد؟ */
  canAddChild: boolean;
}

export interface FlattenOptions<T extends HierarchicalEntity> {
  expandedIds: Set<string>;

  /** اگر تعریف شود، فیلتر اعمال می‌شود و گره‌های مطابق + والدینشان نمایش داده می‌شوند */
  matchesFilter?: (item: T) => boolean;

  sortChildren?: (a: T, b: T) => number;

  isModified?: (id: string) => boolean;
  isSelected?: (id: string) => boolean;
  isDragging?: (id: string) => boolean;
  isNew?: (id: string) => boolean;
  dragOverId?: string | null;
  canAddChild?: (id: string) => boolean;
}

/**
 * تبدیل درخت به آرایه‌ی خطی مرتب‌شده برای رندر جدول.
 *
 * دو حالت:
 *   ۱. بدون فیلتر: فقط گره‌های expanded و فرزندانشان نمایش داده می‌شوند.
 *   ۲. با فیلتر: گره‌های مطابق + همه‌ی والدینشان نمایش داده می‌شوند
 *      و مسیر تا گره‌های مطابق به‌صورت خودکار باز می‌شود.
 */
export function flattenTree<T extends HierarchicalEntity>(
  items: T[],
  options: FlattenOptions<T>,
): FlattenedNode<T>[] {
  const childrenMap = buildChildrenMap(items);

  if (options.sortChildren) {
    childrenMap.forEach((arr) => arr.sort(options.sortChildren!));
  }

  const isFiltering = !!options.matchesFilter;
  const visibleSet = new Set<string>();
  const matchedSet = new Set<string>();

  if (isFiltering) {
    const itemsMap = new Map<string, T>();
    items.forEach((it) => itemsMap.set(it.id, it));

    for (const item of items) {
      if (!options.matchesFilter!(item)) continue;

      matchedSet.add(item.id);
      visibleSet.add(item.id);

      // همه‌ی والدین را هم visible کن
      let cur: T | undefined = item;
      while (cur && cur.parentId) {
        if (visibleSet.has(cur.parentId)) break; // به بالاتر قبلاً رسیدیم
        visibleSet.add(cur.parentId);
        cur = itemsMap.get(cur.parentId);
      }
    }
  }

  const result: FlattenedNode<T>[] = [];

  const traverse = (parentId: string | null, depth: number) => {
    const children = childrenMap.get(parentId) ?? [];

    for (const child of children) {
      if (isFiltering && !visibleSet.has(child.id)) continue;

      const grandChildren = childrenMap.get(child.id) ?? [];
      const hasChildren = grandChildren.length > 0;

      // آیا باید فرزندان باز شوند؟
      const shouldTraverse = hasChildren
        ? isFiltering
          ? grandChildren.some((c) => visibleSet.has(c.id))
          : options.expandedIds.has(child.id)
        : false;

      const isExpanded = isFiltering
        ? shouldTraverse
        : options.expandedIds.has(child.id);

      result.push({
        node: child,
        depth,
        hasChildren,
        isExpanded,
        isModified: options.isModified?.(child.id) ?? false,
        isSelected: options.isSelected?.(child.id) ?? false,
        isDragging: options.isDragging?.(child.id) ?? false,
        isDragOver: options.dragOverId === child.id,
        isNew: options.isNew?.(child.id) ?? false,
        matchesSearch: !isFiltering || matchedSet.has(child.id),
        canAddChild: options.canAddChild?.(child.id) ?? true,
      });

      if (shouldTraverse) {
        traverse(child.id, depth + 1);
      }
    }
  };

  traverse(null, 0);
  return result;
}