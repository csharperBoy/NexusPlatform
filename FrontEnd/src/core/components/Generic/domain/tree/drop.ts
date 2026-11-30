import type { HierarchicalEntity } from '../../api/entities';
import type { DepthInfo } from './depth';
import { isDescendant } from './hierarchy';

export type DropInvalidReason = 'cycle' | 'self' | 'maxDepth' | 'sameParent';

export interface DropCheckResult {
  valid: boolean;
  invalidIds: string[];
  reason?: DropInvalidReason;
}

export interface DropCheckOptions<T extends HierarchicalEntity> {
  itemsMap: Map<string, T>;
  depthInfo: DepthInfo | null;
  maxDepth?: number | null;
}

/**
 * بررسی اینکه آیا می‌توان `movedIds` را زیرِ `targetParentId` منتقل کرد.
 *
 * targetParentId=null یعنی انتقال به ریشه.
 *
 * موارد نامعتبر:
 *   - self: movedId == targetParentId
 *   - cycle: targetParentId نواده‌ی movedId باشد
 *   - sameParent: قبلاً همین والد را دارد (بی‌فایده)
 *   - maxDepth: زیردرخت از عمق مجاز عبور می‌کند
 */
export function canDrop<T extends HierarchicalEntity>(
  movedIds: string[],
  targetParentId: string | null,
  options: DropCheckOptions<T>,
): DropCheckResult {
  const invalidIds: string[] = [];
  let firstReason: DropInvalidReason | undefined;

  for (const id of movedIds) {
    const node = options.itemsMap.get(id);

    // self
    if (id === targetParentId) {
      invalidIds.push(id);
      firstReason ??= 'self';
      continue;
    }

    // cycle
    if (targetParentId && isDescendant(targetParentId, id, options.itemsMap)) {
      invalidIds.push(id);
      firstReason ??= 'cycle';
      continue;
    }

    // same parent
    if (node && node.parentId === targetParentId) {
      invalidIds.push(id);
      firstReason ??= 'sameParent';
      continue;
    }

    // maxDepth
    if (options.maxDepth != null && options.depthInfo) {
      const targetDepth = targetParentId
        ? options.depthInfo.depth.get(targetParentId) ?? 0
        : -1; // ریشه = depth -1، فرزندانش در depth 0

      const newDepth = targetDepth + 1;
      const subtreeHeight = options.depthInfo.height.get(id) ?? 0;

      if (newDepth + subtreeHeight >= options.maxDepth) {
        invalidIds.push(id);
        firstReason ??= 'maxDepth';
        continue;
      }
    }
  }

  return {
    valid: invalidIds.length === 0,
    invalidIds,
    reason: firstReason,
  };
}