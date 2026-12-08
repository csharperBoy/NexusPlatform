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
  refresh: async (opts?: CrudApiOptions) => {
    await get().fetchData(opts);
  },
  fetchData: async (opts?: CrudApiOptions) => {
    set({ isLoading: true, error: null });
    try {
      const { api, apiOptions, serverFilterValues, pagination } = get();
      const merged = { ...apiOptions, ...opts };

      const params: {
        filters?: Record<string, unknown>;
        pagination?: { pageIndex: number; pageSize: number };
        sort?: { by: string; direction: 'asc' | 'desc' };
      } = { filters: serverFilterValues };

      if (pagination && pagination.mode === 'server') {
        params.pagination = {
          pageIndex: pagination.pageIndex,
          pageSize: pagination.pageSize,
        };
      }
      const { sortState } = get();
      if (sortState.key && pagination?.mode === 'server') {
        params.sort = { by: sortState.key, direction: sortState.direction };
      }
      const result = await api.getList(params, merged);

      set({
        items: result.items,
        initialItems: JSON.parse(JSON.stringify(result.items)),
        totalCount: result.totalCount,
        isLoading: false,
      });

      // ─── فقط totalCount را آپدیت کن. pageIndex را ریست نکن ───
      if (get().pagination) {
        const cur = get().pagination!;
        set({
          pagination: { ...cur, totalCount: result.totalCount },
        });
      }
    } catch (e: any) {
      set({ error: e?.message ?? 'خطا در دریافت داده‌ها', isLoading: false });
    }
  },

  loadMore: async (opts?: CrudApiOptions) => {
    const state = get();
    const { pagination } = state;
    if (!pagination || pagination.mode !== 'server') return;

    const nextPageIndex = pagination.pageIndex + 1;
    const nextPageStart = nextPageIndex * pagination.pageSize;
    if (nextPageStart >= pagination.totalCount) return;
    if (state.isLoading) return;

    set({ isLoading: true });
    try {
      const { api, apiOptions, serverFilterValues } = state;
      const merged = { ...apiOptions, ...opts };
      const result = await api.getList(
        {
          filters: serverFilterValues,
          pagination: { pageIndex: nextPageIndex, pageSize: pagination.pageSize },
        },
        merged,
      );

      set((s) => ({
        items: [...s.items, ...result.items],
        initialItems: [...s.initialItems, ...JSON.parse(JSON.stringify(result.items))],
        totalCount: result.totalCount,
        isLoading: false,
        pagination: s.pagination
          ? { ...s.pagination, pageIndex: nextPageIndex, totalCount: result.totalCount }
          : null,
      }));
    } catch (e: any) {
      set({ error: e?.message ?? 'خطا در بارگذاری بیشتر', isLoading: false });
    }
  },

  setItems: (updater) =>
    set((state) => ({
      items:
        typeof updater === 'function'
          ? (updater as (prev: TDto[]) => TDto[])(state.items)
          : updater,
    })),

  setInitialItems: (items) => set({ initialItems: JSON.parse(JSON.stringify(items)) }),

  resetToInitial: () =>
    set((state) => ({ items: JSON.parse(JSON.stringify(state.initialItems)) })),

  clearError: () => set({ error: null }),
});