import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { SelectionMode, SelectionSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createSelectionSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(config: { mode: SelectionMode }): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  SelectionSlice
> => (set, get) => ({
  selectedIds: new Set<string>(),
  lastSelectedId: null,

  setSelectedIds: (ids) => set({ selectedIds: ids }),
  clearSelection: () => set({ selectedIds: new Set(), lastSelectedId: null }),

  toggleSelection: (id) => {
    if (config.mode === 'single') {
      set({ selectedIds: new Set([id]), lastSelectedId: id });
      return;
    }
    set((s) => {
      const next = new Set(s.selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedIds: next, lastSelectedId: id };
    });
  },

  selectOnly: (id) => set({ selectedIds: new Set([id]), lastSelectedId: id }),

  selectRange: (fromId, toId, orderedIds) => {
    if (config.mode === 'single') return;
    const a = orderedIds.indexOf(fromId);
    const b = orderedIds.indexOf(toId);
    if (a === -1 || b === -1) return;

    const [start, end] = a < b ? [a, b] : [b, a];
    set((s) => {
      const next = new Set(s.selectedIds);
      orderedIds.slice(start, end + 1).forEach((id) => next.add(id));
      return { selectedIds: next };
    });
  },
});