/**
 * FEATURES · form-modal, form-page, view-mode, relation-column, detail-column,
 *            offline-queue
 * LAYER    · slices
 * ────────────────────────────────────────────────────────────
 */
import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { FormSlice, FormPresentation } from './types';
import type { CrudBaseState } from './storeType';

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
        const syncFn = direction === 'lefts' ? api.syncLefts : api.syncRights;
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

/**
 * Sync استیج‌شده‌ی detail items بعد از ساخت master.
 * در add mode، detail‌ها tempId دارند (هنوز روی سرور نیستند). بعد از api.create
 * و گرفتن masterId واقعی، با batchCreate همه را می‌سازیم.
 */
async function syncStagedDetails<T>(
  columns: any[],
  pendingDetails: Record<string, any[]>,
  masterId: string,
): Promise<void> {
  const detailCols = columns.filter(
    (c) => c.type === 'detail' && c.detailConfig?.detailApi,
  );
  if (detailCols.length === 0) return;

  const tasks: Promise<void>[] = [];

  for (const col of detailCols) {
    const colKey = String(col.key);
    const items = pendingDetails[colKey];
    if (!items || items.length === 0) continue;

    const cfg = col.detailConfig!;
    const cmds = items.map((item: any) => {
      const draft = { ...(cfg.getCreateDefaults?.() ?? {}), ...item };
      delete draft.id;
      return cfg.mapToCreate ? cfg.mapToCreate(draft) : draft;
    });

    tasks.push(
      cfg.detailApi
        .batchCreate(masterId, cmds)
        .then((res: any) => {
          if (!res?.succeeded) {
            console.error(
              `[formSlice] batchCreate detail ${colKey} returned failed:`,
              res,
            );
          }
        })
        .catch((e: any) => {
          console.error(`[formSlice] batchCreate detail ${colKey} failed:`, e);
        }),
    );
  }

  await Promise.all(tasks);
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

  submitForm: async (data, pendingDetails) => {
    const state = get();
    if (state.formMode === 'closed' || state.formMode === 'view') return;

    set({ isFormSaving: true, formError: null });

    try {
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

        if (!res.offlineQueued) {
          // sync relations
          await syncRelations(relationCols, relationValues, res.id);

          // sync staged details
          if (pendingDetails && Object.keys(pendingDetails).length > 0) {
            await syncStagedDetails(state.columns, pendingDetails, res.id);
          }
        } else {
          const hasRels = relationCols.length > 0;
          const hasDetails = pendingDetails && Object.keys(pendingDetails).length > 0;
          if (hasRels || hasDetails) {
            console.warn(
              '[formSlice] offline create — relations/details not synced.',
            );
          }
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
            ? 'ارتباط قطع است. رکورد در صف ذخیره شد.'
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

      // new item (inline draft)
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