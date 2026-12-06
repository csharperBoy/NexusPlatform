import type { StateCreator } from 'zustand';
import type { HierarchicalEntity } from '../api/entities';
import type { TreeSlice } from './types';
import type { TreeStoreState } from './storeType';
import { canDrop } from '../domain/tree/drop';
import { computeDepthInfo, canPlaceChildAt } from '../domain/tree/depth';
import { canCreateResource } from '../domain';
export interface TreeSliceConfig {
  maxDepth?: number;
}

export const createTreeSlice = <
  TDto extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(
  config: TreeSliceConfig,
): StateCreator<
  TreeStoreState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  TreeSlice<TDto>
> => (set, get) => ({
  expandedIds: new Set<string>(),
  draggedIds: [],
  dragOverId: null,
  isOverRootZone: false,
  depthInfo: computeDepthInfo([], config.maxDepth),
  maxDepth: config.maxDepth,

  toggleExpand: (id) =>
    set((s) => {
      const next = new Set(s.expandedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { expandedIds: next };
    }),

  setExpanded: (id, expanded) =>
    set((s) => {
      const has = s.expandedIds.has(id);
      if (has === expanded) return s;
      const next = new Set(s.expandedIds);
      if (expanded) next.add(id);
      else next.delete(id);
      return { expandedIds: next };
    }),

  expandAll: () => {
    const parents = new Set<string>();
    const items = get().items;
    items.forEach((p) => {
      if (items.some((c) => c.parentId === p.id)) parents.add(p.id);
    });
    set({ expandedIds: parents });
  },

  collapseAll: () => set({ expandedIds: new Set() }),

  setDraggedIds: (ids) => set({ draggedIds: ids }),
  setDragOverId: (id) => set({ dragOverId: id }),
  setIsOverRootZone: (v) => set({ isOverRootZone: v }),

  canMoveNodes: (ids, targetParentId) => {
    const state = get();
    const itemsMap = new Map(state.items.map((it) => [it.id, it]));
    return canDrop(ids, targetParentId, {
      itemsMap,
      depthInfo: state.depthInfo,
      maxDepth: state.maxDepth,
    });
  },

  moveNodes: (ids, targetParentId) => {
    const state = get();
    const itemsMap = new Map(state.items.map((it) => [it.id, it]));
    const check = canDrop(ids, targetParentId, {
      itemsMap,
      depthInfo: state.depthInfo,
      maxDepth: state.maxDepth,
    });

    if (!check.valid) return check;

    const moved = new Set(ids);
    set((s) => ({
      items: s.items.map((it) =>
        moved.has(it.id) ? ({ ...it, parentId: targetParentId } as TDto) : it,
      ),
      expandedIds: targetParentId
        ? (() => {
            const next = new Set(s.expandedIds);
            next.add(targetParentId);
            return next;
          })()
        : s.expandedIds,
    }));

    return check;
  },

  addChild: (parentId) => {
    const state = get();
    if (!canCreateResource(state.permissionMode, state.resourcePermissions)) return null;
   
    if (parentId != null) {
      const parentDepth = state.depthInfo?.depth.get(parentId) ?? 0;
      if (!canPlaceChildAt(parentDepth, state.maxDepth)) return null;
    } else if (state.maxDepth != null && state.maxDepth <= 0) {
      return null;
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const draft: Record<string, unknown> = { id: tempId, parentId };

    state.columns.forEach((col) => {
      const key = String(col.key);
      if (col.type === 'multi-select' || col.type === 'taginput') draft[key] = [];
      else if (col.type === 'boolean' || col.valueType === 'boolean') draft[key] = false;
      else if (col.valueType === 'number') draft[key] = null;
      else draft[key] = '';
    });

    const defaults = state.getCreateDefaults?.();
    if (defaults) Object.assign(draft, defaults);

    set((s) => ({
      items: [draft as TDto, ...s.items],
      newItemIds: new Set(s.newItemIds).add(tempId),
      expandedIds: parentId ? new Set(s.expandedIds).add(parentId) : s.expandedIds,
      selectedIds: new Set([tempId]),
      lastSelectedId: tempId,
    }));

    return tempId;
  },

  discardNew: (id) => {
    const state = get();

    const childrenMap = new Map<string, string[]>();
    state.items.forEach((it) => {
      if (!it.parentId) return;
      if (!childrenMap.has(it.parentId)) childrenMap.set(it.parentId, []);
      childrenMap.get(it.parentId)!.push(it.id);
    });

    const descendants: string[] = [];
    const queue = [...(childrenMap.get(id) ?? [])];
    const seen = new Set([id]);
    while (queue.length) {
      const cur = queue.shift()!;
      if (seen.has(cur)) continue;
      seen.add(cur);
      descendants.push(cur);
      queue.push(...(childrenMap.get(cur) ?? []));
    }

    const toRemove = new Set([id]);
    const toReset: string[] = [];
    descendants.forEach((d) => {
      if (state.newItemIds.has(d)) toRemove.add(d);
      else toReset.push(d);
    });

    if (toReset.length > 0) {
      const ok = window.confirm(
        `این گره ${toReset.length} فرزند ذخیره‌شده دارد. با حذف آن، این فرزندان به ریشه منتقل می‌شوند. ادامه می‌دهید؟`,
      );
      if (!ok) return;
    }

    const resetSet = new Set(toReset);

    set((s) => {
      const nextNew = new Set(s.newItemIds);
      toRemove.forEach((x) => nextNew.delete(x));
      const nextSelected = new Set(s.selectedIds);
      toRemove.forEach((x) => nextSelected.delete(x));

      return {
        items: s.items
          .filter((it) => !toRemove.has(it.id))
          .map((it) =>
            resetSet.has(it.id) ? ({ ...it, parentId: null } as TDto) : it,
          ),
        newItemIds: nextNew,
        selectedIds: nextSelected,
        lastSelectedId:
          s.lastSelectedId && toRemove.has(s.lastSelectedId)
            ? null
            : s.lastSelectedId,
      };
    });
  },
});