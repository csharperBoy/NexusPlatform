/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · sorting
 * LAYER    · slices
 * ────────────────────────────────────────────────────────────
 */
import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { SortDirection, SortingSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createSortingSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  SortingSlice
> => (set, get) => ({
  sortState: { key: null, direction: 'asc' },

  setSort: (key, direction) => {
    set({ sortState: { key, direction } });
    // اگر server mode → refetch (client mode → effect در hook)
    const state = get();
    if (state.pagination?.mode === 'server') {
      state.fetchData().catch((e: any) =>
        console.error('[sortingSlice] fetchData failed:', e),
      );
    }
  },

  toggleSort: (key) => {
    const { sortState } = get();
    let next: { key: string | null; direction: SortDirection };
    if (sortState.key !== key) {
      next = { key, direction: 'asc' };
    } else if (sortState.direction === 'asc') {
      next = { key, direction: 'desc' };
    } else {
      next = { key: null, direction: 'asc' }; // reset
    }
    get().setSort(next.key as string, next.direction);
    if (next.key === null) {
      set({ sortState: next });
    }
  },

  clearSort: () => set({ sortState: { key: null, direction: 'asc' } }),
});