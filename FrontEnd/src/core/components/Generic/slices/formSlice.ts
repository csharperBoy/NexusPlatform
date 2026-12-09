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
  openViewForm: (item, opts) => {
    set({
      formMode: 'view',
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
    if (state.formMode === 'closed' || state.formMode === 'view') return;

    set({ isFormSaving: true, formError: null });

    try {
      // ═══════════ ADD — مستقیم به سرور ═══════════
      if (state.formMode === 'add') {
        const defaults = state.getCreateDefaults?.() ?? {};
        const draft = {
          ...defaults,
          ...data,
          ...(state.formParentId != null ? { parentId: state.formParentId } : {}),
        } as unknown as TDto;

        const cmd = state.mapToCreate
          ? state.mapToCreate(draft)
          : (draft as unknown as TCreateCmd);

        const res = await state.api.create(cmd, state.apiOptions);
        const newItem = { ...draft, id: res.id } as TDto;

        set((s) => ({
          items: [newItem, ...s.items],
          initialItems: res.offlineQueued
            ? s.initialItems
            : [newItem, ...s.initialItems],
          // فقط اگر offline queue شد، در newItemIds می‌ماند (چون هنوز در سرور نیست)
          newItemIds: res.offlineQueued
            ? new Set(s.newItemIds).add(res.id)
            : s.newItemIds,
          selectedIds: new Set([res.id]),
          lastSelectedId: res.id,
          formMode: 'closed',
          formTarget: null,
          formParentId: null,
          isFormSaving: false,
          successMessage: res.offlineQueued
            ? 'ارتباط قطع است. رکورد در صف ذخیره شد.'
            : 'رکورد جدید ثبت شد.',
        }));

        const msg = get().successMessage;
        if (msg) {
          setTimeout(() => {
            if (get().successMessage === msg) set({ successMessage: null });
          }, 4000);
        }
        return;
      }

      // ═══════════ EDIT — مستقیم به سرور ═══════════
      const target = state.formTarget;
      if (!target) throw new Error('edit target missing');

      const updated = { ...target, ...data } as TDto;

      // آیتم‌های جدید (پیش‌نویس inline) هنوز در سرور نیستند — فقط local
      if (state.newItemIds.has(target.id)) {
        set((s) => ({
          items: s.items.map((it) => (it.id === target.id ? updated : it)),
          formMode: 'closed',
          formTarget: null,
          isFormSaving: false,
        }));
        return;
      }

      const cmd = state.mapToUpdate
        ? state.mapToUpdate(updated)
        : (updated as unknown as TUpdateCmd);

      await state.api.update(target.id, cmd, state.apiOptions);

      set((s) => ({
        items: s.items.map((it) => (it.id === target.id ? updated : it)),
        initialItems: s.initialItems.map((it) => (it.id === target.id ? updated : it)),
        formMode: 'closed',
        formTarget: null,
        isFormSaving: false,
        successMessage: 'تغییرات ذخیره شد.',
      }));

      setTimeout(() => {
        if (get().successMessage === 'تغییرات ذخیره شد.') {
          set({ successMessage: null });
        }
      }, 4000);
    } catch (err: any) {
      set({
        isFormSaving: false,
        formError: err?.message ?? 'خطا در ارسال فرم',
      });
    }
  },
});