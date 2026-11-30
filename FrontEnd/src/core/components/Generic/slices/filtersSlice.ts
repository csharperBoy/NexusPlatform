import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { FiltersSlice } from './types';
import type { FlatStoreState } from './storeType';

export const createFiltersSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  FlatStoreState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  FiltersSlice
> => (set) => ({
  globalSearch: '',
  columnFilters: {},

  setGlobalSearch: (q: string) => set({ globalSearch: q }),

  setColumnFilter: (columnKey: string, value: string) =>
    set((state) => ({
      columnFilters: { ...state.columnFilters, [columnKey]: value },
    })),

  clearFilters: () => set({ globalSearch: '', columnFilters: {} }),
});