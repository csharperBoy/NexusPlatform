import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { EditingSlice } from './types';
import type { CrudBaseState } from './storeType';
import { normalizeValue } from '../domain/columns/normalize';

export const createEditingSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  EditingSlice<TDto>
> => (set, get) => ({
  newItemIds: new Set<string>(),
  modifiedIds: new Set<string>(),
  deletedIds: new Set<string>(),

  setField: (id, field, value) => {
    const col = get().columns.find((c) => String(c.key) === field);
    const normalized = normalizeValue(col, value);

    set((s) => ({
      items: s.items.map((it) =>
        it.id === id ? ({ ...it, [field]: normalized } as TDto) : it,
      ),
    }));
  },

  resetChanges: () => {
    set({
      items: JSON.parse(JSON.stringify(get().initialItems)),
      newItemIds: new Set(),
      deletedIds: new Set(),
    });
  },
});