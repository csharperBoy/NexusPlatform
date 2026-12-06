import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { CrudApiOptions } from '../api/apiOptions';
import type { DataSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createDataSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  DataSlice<TDto>
> => (set, get) => ({
  items: [],
  initialItems: [],
  totalCount: 0,
  isLoading: false,
  error: null,

  fetchData: async (opts?: CrudApiOptions) => {
    set({ isLoading: true, error: null });
    try {
      const { api, apiOptions, serverFilterValues } = get();
      const merged = { ...apiOptions, ...opts };
      const result = await api.getList({ filters: serverFilterValues }, merged);
      set({
        items: result.items,
        initialItems: JSON.parse(JSON.stringify(result.items)),
        totalCount: result.totalCount,
        isLoading: false,
      });
      if (get().pagination) {
        set({ pagination: { ...get().pagination!, totalCount: result.totalCount } });
      }
    } catch (e: any) {
      set({ error: e?.message ?? 'خطا در دریافت داده‌ها', isLoading: false });
    }
  },

  setItems: (updater) =>
    set((state) => ({
      items: typeof updater === 'function' ? (updater as (prev: TDto[]) => TDto[])(state.items) : updater,
    })),

  setInitialItems: (items) => set({ initialItems: JSON.parse(JSON.stringify(items)) }),

  resetToInitial: () =>
    set((state) => ({ items: JSON.parse(JSON.stringify(state.initialItems)) })),

  clearError: () => set({ error: null }),
});