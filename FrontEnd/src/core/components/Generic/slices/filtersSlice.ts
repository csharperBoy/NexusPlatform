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
> => (set) => ({
  globalSearch: '',
  columnFilters: {},
  serverFilterValues: {},

  setGlobalSearch: (q) => set({ globalSearch: q }),
  setColumnFilter: (columnKey, value) =>
    set((s) => ({ columnFilters: { ...s.columnFilters, [columnKey]: value } })),
  setServerFilter: (key, value) =>
    set((s) => ({ serverFilterValues: { ...s.serverFilterValues, [key]: value } })),
  clearFilters: () => set({ globalSearch: '', columnFilters: {}, serverFilterValues: {} }),
});