import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { PaginationSlice, PaginationState } from './types';
import type { CrudBaseState } from './storeType';

export const createPaginationSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(initial: PaginationState | null): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  PaginationSlice
> => (set, get) => ({
  pagination: initial,

  setPagination: (partial) => {
    if (partial === null) {
      set({ pagination: null });
      return;
    }
    set((s) => ({
      pagination: {
        pageIndex: partial.pageIndex ?? s.pagination?.pageIndex ?? 0,
        pageSize: partial.pageSize ?? s.pagination?.pageSize ?? 10,
        totalCount:
          partial.totalCount ?? s.pagination?.totalCount ?? get().items.length,
        mode: partial.mode ?? s.pagination?.mode ?? 'client',
      },
    }));
  },
});