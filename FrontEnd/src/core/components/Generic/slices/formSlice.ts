import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { FormSlice, FormPresentation } from './types';
import type { CrudBaseState } from './storeType';

export const createFormSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  FormSlice<TDto>
> => (set, get) => ({
  formMode: 'closed',
  formTarget: null,
  formParentId: null,
  formPresentation: 'modal',
  isFormSaving: false,
  formError: null,

  openAddForm: (opts) => {
    set({
      formMode: 'add',
      formTarget: null,
      formParentId: opts?.parentId ?? null,
      formPresentation: opts?.presentation ?? 'modal',
      formError: null,
    });
  },

  openEditForm: (item, opts) => {
    set({
      formMode: 'edit',
      formTarget: item,
      formParentId: null,
      formPresentation: opts?.presentation ?? 'modal',
      formError: null,
    });
  },

  closeForm: () => {
    if (get().isFormSaving) return;
    set({
      formMode: 'closed',
      formTarget: null,
      formParentId: null,
      formError: null,
    });
  },

  setFormPresentation: (presentation: FormPresentation) =>
    set({ formPresentation: presentation }),

  submitForm: async (data) => {
    const state = get();
    if (state.formMode === 'closed') return;

    set({ isFormSaving: true, formError: null });

    try {
      if (state.formMode === 'add') {
        const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
        const defaults = state.getCreateDefaults?.() ?? {};

        const draft: Record<string, unknown> = {
          ...defaults,
          ...data,
          id: tempId,
          ...(state.formParentId != null ? { parentId: state.formParentId } : {}),
        };

        set((s) => ({
          items: [draft as TDto, ...s.items],
          newItemIds: new Set(s.newItemIds).add(tempId),
          selectedIds: new Set([tempId]),
          lastSelectedId: tempId,
          formMode: 'closed',
          formTarget: null,
          formParentId: null,
          isFormSaving: false,
        }));
      } else {
        const target = state.formTarget;
        if (!target) throw new Error('edit target missing');

        set((s) => ({
          items: s.items.map((it) =>
            it.id === target.id ? ({ ...it, ...data } as TDto) : it,
          ),
          formMode: 'closed',
          formTarget: null,
          isFormSaving: false,
        }));
      }
    } catch (err: any) {
      set({
        isFormSaving: false,
        formError: err?.message ?? 'خطا در ارسال فرم',
      });
    }
  },
});