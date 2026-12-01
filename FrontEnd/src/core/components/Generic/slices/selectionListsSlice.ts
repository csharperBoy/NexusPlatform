import type { StateCreator } from 'zustand';
import type { SelectionListDto } from '../api/entities';
import type { SelectionListsSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createSelectionListsSlice = <
  TDto extends import('../api/entities').BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  SelectionListsSlice
> => (set) => ({
  selectionLists: {},

  setSelectionList: (key: string, list: SelectionListDto[]) =>
    set((state) => ({
      selectionLists: { ...state.selectionLists, [key]: list },
    })),

  setSelectionLists: (lists) => set({ selectionLists: lists }),
});