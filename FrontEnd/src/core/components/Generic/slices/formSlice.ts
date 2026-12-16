/**
 * FEATURES · form-modal, form-page, view-mode, relation-column,
 *            offline-queue
 * LAYER    · slices
 * ────────────────────────────────────────────────────────────
 */
import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { FormSlice, FormPresentation } from './types';
import type { CrudBaseState } from './storeType';

/**
 * sync رابطه‌ها برای یک entity.
 * direction از relationConfig خوانده می‌شود (پیش‌فرض: 'rights').
 * خطا در sync هرگز throw نمی‌شود (فقط log) — چون update/create اصلی موفق بوده.
 */
async function syncRelations<T>(
  relationCols: any[],
  relationValues: Record<string, string[]>,
  entityId: string,
): Promise<void> {
  if (relationCols.length === 0) return;

  await Promise.all(
    relationCols.map(async (col) => {
      const key = String(col.key);
      const ids = relationValues[key];
      if (!Array.isArray(ids)) return;

      const direction = col.relationConfig?.direction ?? 'rights';
      const api = col.relationConfig.associationApi;

      try {
        const syncFn = direction === 'lefts' ? api.syncLefts : api.sync;
        await syncFn(
          entityId,
          ids.map((id: string) => ({ id, description: null })),
        );
      } catch (e) {
        console.error(`[formSlice] sync ${key} failed:`, e);
      }
    }),
  );
}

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
      // ─── جدا کردن relation fields از normal data ───
      const relationCols = state.columns.filter(
        (c) => c.type === 'relation' && c.relationConfig?.associationApi,
      );
      const relationKeys = new Set(relationCols.map((c) => String(c.key)));
      const relationValues: Record<string, string[]> = {};
      const normalData: Record<string, unknown> = {};

      for (const [k, v] of Object.entries(data)) {
        if (relationKeys.has(k)) {
          relationValues[k] = Array.isArray(v) ? v.map(String) : [];
        } else {
          normalData[k] = v;
        }
      }

      // ═══════════ ADD ═══════════
      if (state.formMode === 'add') {
        const defaults = state.getCreateDefaults?.() ?? {};
        const draft = {
          ...defaults,
          ...normalData,
          ...(state.formParentId != null ? { parentId: state.formParentId } : {}),
        } as unknown as TDto;

        const cmd = state.mapToCreate
          ? state.mapToCreate(draft)
          : (draft as unknown as TCreateCmd);

        const res = await state.api.create(cmd, state.apiOptions);
        const newItem = { ...draft, id: res.id } as TDto;

        // ─── sync relations ───
        // اگر offline queue شد، tempId در سرور وجود ندارد → sync بی‌معنی است.
        // کاربر باید بعد از آنلاین شدن، ارتباطات را دوباره اعمال کند.
        if (!res.offlineQueued) {
          await syncRelations(relationCols, relationValues, res.id);
        } else if (relationCols.length > 0) {
          console.warn(
            '[formSlice] offline create — relations not synced (user must re-apply after online).',
          );
        }

        set((s) => ({
          items: [newItem, ...s.items],
          initialItems: res.offlineQueued
            ? s.initialItems
            : [newItem, ...s.initialItems],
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
            ? 'ارتباط قطع است. رکورد در صف ذخیره شد (ارتباطات ذخیره نشد — بعداً اعمال کنید).'
            : 'رکورد جدید ثبت شد.',
        }));

        setTimeout(() => {
          if (get().successMessage) set({ successMessage: null });
        }, 4000);
        return;
      }

      // ═══════════ EDIT ═══════════
      const target = state.formTarget;
      if (!target) throw new Error('edit target missing');

      const updated = { ...target, ...normalData } as TDto;

      // ─── new item (inline draft — هنوز در سرور نیست) ───
      // sync انجام نمی‌شود. در saveSlice (batch save) با realId انجام خواهد شد.
      if (state.newItemIds.has(target.id)) {
        set((s) => ({
          items: s.items.map((it) => (it.id === target.id ? updated : it)),
          formMode: 'closed',
          formTarget: null,
          isFormSaving: false,
        }));
        return;
      }

      // ─── existing item ───
      const cmd = state.mapToUpdate
        ? state.mapToUpdate(updated)
        : (updated as unknown as TUpdateCmd);

      await state.api.update(target.id, cmd, state.apiOptions);

      // ─── sync relations ───
      // اگر offline بود، update و sync هر دو به queue می‌روند (به ترتیب)
      // و در processQueue به ترتیب اجرا می‌شوند → درست.
      await syncRelations(relationCols, relationValues, target.id);

      set((s) => ({
        items: s.items.map((it) => (it.id === target.id ? updated : it)),
        initialItems: s.initialItems.map((it) =>
          it.id === target.id ? updated : it,
        ),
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