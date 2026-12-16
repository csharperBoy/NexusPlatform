/**
 * FEATURES · excel-import, tree-import
 * LAYER    · domain/excel
 * ──────────────────────────────────────────────────────────── */
import type { HierarchicalEntity } from '../../api';
import type { PreparedRow } from './types';

export function resolveTreeParents<T extends HierarchicalEntity>(
  prepared: PreparedRow[],
  snapshot: T[],
  idxByMatch: Map<string, number>,
  addedIds: string[],
  changedIds: Set<string>,
  maxDepth?: number,
): {
  parentResolved: number;
  parentUnresolved: number;
  parentSelfRef: number;
  parentPromotedToRoot: number;
  parentCycles: number;
  parentMaxDepth: number;
} {
  let parentResolved = 0;
  let parentUnresolved = 0;
  let parentSelfRef = 0;
  let parentPromotedToRoot = 0;
  let parentCycles = 0;
  let parentMaxDepth = 0;

  // ─── Pass 1: resolve parentIds ───
  for (const { matchVal, parentMatchVal } of prepared) {
    const idx = idxByMatch.get(matchVal);
    if (idx == null) continue;

    const target = snapshot[idx] as any;

    // ─── empty parent cell → ریشه ───
    if (!parentMatchVal) {
      if (target.parentId != null) {
        target.parentId = null;
        parentPromotedToRoot++;
        if (!addedIds.includes(target.id)) changedIds.add(target.id);
      }
      continue;
    }

    // ─── self-ref ───
    if (parentMatchVal === matchVal) {
      parentSelfRef++;
      continue;
    }

    const parentIdx = idxByMatch.get(parentMatchVal);
    if (parentIdx == null) {
      parentUnresolved++;
      continue;
    }

    const parentId = String((snapshot[parentIdx] as any).id);
    if (target.parentId !== parentId) {
      target.parentId = parentId;
      parentResolved++;
      if (!addedIds.includes(target.id)) changedIds.add(target.id);
    }
  }

  // ─── Pass 2: cycle detection ───
  const parentOf = new Map<string, string | null>();
  snapshot.forEach((it) =>
    parentOf.set(String(it.id), it.parentId == null ? null : String(it.parentId)),
  );

  const depthOf = new Map<string, number>();
  const visit = (id: string, seen: Set<string>): number => {
    if (depthOf.has(id)) return depthOf.get(id)!;
    if (seen.has(id)) return -1;
    seen.add(id);
    const pid = parentOf.get(id);
    if (pid == null) {
      depthOf.set(id, 0);
      return 0;
    }
    const d = visit(pid, seen);
    if (d < 0) return -1;
    depthOf.set(id, d + 1);
    return d + 1;
  };

  const newIdsSet = new Set(addedIds);

  for (const it of snapshot) {
    const id = String(it.id);
    if (!newIdsSet.has(id) && !changedIds.has(id)) continue;

    const d = visit(id, new Set());
    if (d < 0) {
      (it as any).parentId = null;
      parentOf.set(id, null);
      depthOf.delete(id);
      parentCycles++;
    } else if (maxDepth != null && d >= maxDepth) {
      (it as any).parentId = null;
      parentOf.set(id, null);
      depthOf.delete(id);
      parentMaxDepth++;
    }
  }

  return {
    parentResolved,
    parentUnresolved,
    parentSelfRef,
    parentPromotedToRoot,
    parentCycles,
    parentMaxDepth,
  };
}