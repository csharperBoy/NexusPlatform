/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · client-filters, server-side-filters
 * LAYER    · slices
 * ────────────────────────────────────────────────────────────
 */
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
> => (set, get) => {
  /**
   * fetch بعد از تغییر فیلتر سرور.
   * اگر pageIndex !== 0 باشد، setPagination(0) صدا می‌شود و effect در صفحه fetch می‌کند.
   * اگر pageIndex === 0 باشد، fetchData مستقیم صدا می‌شود (بدون وابستگی به effect).
   */
  const refetchAfterFilterChange = () => {
    const state = get();
    const pageIndex = state.pagination?.pageIndex ?? 0;

    if (state.pagination && pageIndex !== 0) {
      state.setPagination({ pageIndex: 0 });
      // fetch از useEffect در صفحه انجام می‌شود
    } else {
      // fetch مستقیم — مستقل از effect
      state.fetchData().catch((e: any) =>
        console.error('[filtersSlice] fetchData failed:', e),
      );
    }
  };

  return {
    globalSearch: '',
    columnFilters: {},
    serverFilterValues: {},

    setGlobalSearch: (q) => set({ globalSearch: q }),

    setColumnFilter: (columnKey, value) =>
      set((s) => ({ columnFilters: { ...s.columnFilters, [columnKey]: value } })),

    setServerFilter: (key, value) => {
      set((s) => ({ serverFilterValues: { ...s.serverFilterValues, [key]: value } }));
      refetchAfterFilterChange();
    },

    setServerFilters: (values) => {
      set({ serverFilterValues: values });
      refetchAfterFilterChange();
    },

    clearFilters: () => {
      set({ globalSearch: '', columnFilters: {}, serverFilterValues: {} });
      refetchAfterFilterChange();
    },
  };
};