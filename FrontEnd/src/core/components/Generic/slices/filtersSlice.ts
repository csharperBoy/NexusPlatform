import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { FiltersSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createFiltersSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  FiltersSlice
> => (set, get) => ({
  globalSearch: '',
  columnFilters: {},
  serverFilterValues: {},

  setGlobalSearch: (q) => set({ globalSearch: q }),

  setColumnFilter: (columnKey, value) =>
    set((s) => ({ columnFilters: { ...s.columnFilters, [columnKey]: value } })),

  setServerFilter: (key, value) => {
    set((s) => ({ serverFilterValues: { ...s.serverFilterValues, [key]: value } }));
    // reset به صفحه 0 اگر الان در صفحه‌ی دیگری هستیم
    // fetch توسط effect در صفحه انجام می‌شود (نه اینجا)
    const state = get();
    if (state.pagination && state.pagination.pageIndex !== 0) {
      state.setPagination({ pageIndex: 0 });
    }
  },

  clearFilters: () => {
    set({ globalSearch: '', columnFilters: {}, serverFilterValues: {} });
    const state = get();
    if (state.pagination && state.pagination.pageIndex !== 0) {
      state.setPagination({ pageIndex: 0 });
    }
  },
});