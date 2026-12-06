import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { EditingSlice } from './types';
import type { CrudBaseState } from './storeType';
import { normalizeValue } from '../domain/columns/normalize';
import { canEditRow ,canCreateResource} from '../domain';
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
  editingRowId: null,

  setField: (id, field, value) => {
    const col = get().columns.find((c) => String(c.key) === field);
    const normalized = normalizeValue(col, value);
    set((s) => ({
      items: s.items.map((it) => (it.id === id ? ({ ...it, [field]: normalized } as TDto) : it)),
    }));
  },

  resetChanges: () =>
    set({
      items: JSON.parse(JSON.stringify(get().initialItems)),
      newItemIds: new Set(),
      deletedIds: new Set(),
      editingRowId: null,
    }),

  addRowInline: () => {
    const state = get();
    if (!canCreateResource(state.permissionMode, state.resourcePermissions)) return null;
   
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const draft: Record<string, unknown> = { id: tempId };
    state.columns.forEach((col) => {
      const key = String(col.key);
      if (col.type === 'multi-select' || col.type === 'taginput') draft[key] = [];
      else if (col.type === 'boolean' || col.valueType === 'boolean') draft[key] = false;
      else if (col.valueType === 'number') draft[key] = null;
      else draft[key] = '';
    });
    const defaults = state.getCreateDefaults?.();
    if (defaults) Object.assign(draft, defaults);
    set((s) => ({
      items: [draft as TDto, ...s.items],
      newItemIds: new Set(s.newItemIds).add(tempId),
      selectedIds: new Set([tempId]),
      lastSelectedId: tempId,
    }));
    return tempId;
  },

  discardNewRow: (id) => {
    if (!get().newItemIds.has(id)) return;
    set((s) => {
      const nextNew = new Set(s.newItemIds);
      nextNew.delete(id);
      const nextSelected = new Set(s.selectedIds);
      nextSelected.delete(id);
      return {
        items: s.items.filter((it) => it.id !== id),
        newItemIds: nextNew,
        selectedIds: nextSelected,
        lastSelectedId: s.lastSelectedId === id ? null : s.lastSelectedId,
        editingRowId: s.editingRowId === id ? null : s.editingRowId,
      };
    });
  },

  openRowEdit: (id) => {
    const state = get();
    if (state.newItemIds.has(id)) return;
    const item = state.items.find((it) => it.id === id);
    if (!item) return;
    if (!canEditRow(item, state.permissionMode, state.resourcePermissions)) return;
    set({ editingRowId: id, selectedIds: new Set([id]), lastSelectedId: id });
  },

  commitRowEdit: () => set({ editingRowId: null }),

  cancelRowEdit: () => {
    const state = get();
    const id = state.editingRowId;
    if (!id) return;
    if (state.newItemIds.has(id)) {
      state.discardNewRow(id);
      return;
    }
    const original = state.initialItems.find((it) => it.id === id);
    if (!original) {
      set({ editingRowId: null });
      return;
    }
    set((s) => ({
      items: s.items.map((it) => (it.id === id ? (JSON.parse(JSON.stringify(original)) as TDto) : it)),
      editingRowId: null,
    }));
  },
});