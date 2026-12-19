/**
 * FEATURES · batch-save, save-strategy, relation-column, offline-queue,
 *            pagination-modes, validation
 * LAYER    · slices
 * ──────────────────────────────────────────────────────────── */
import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { SaveSlice } from './types';
import type { CrudBaseState } from './storeType';
import type { SaveStrategy } from '../domain/save/types';
import { validateField } from '../domain/validation';
import { canEditField } from '../domain/permissions/checks';

export const createSaveSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(
  strategy: SaveStrategy<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  SaveSlice
> => (set, get) => ({
  saving: false,
  saveError: null,
  successMessage: null,

  runSave: async () => {
    const state = get();
    set({ saving: true, saveError: null, successMessage: null });

    try {
      // ═══════ ۰. validate new + modified ═══════
      const validationErrors: string[] = [];
      const allIds = [
        ...Array.from(state.newItemIds),
        ...Array.from(state.modifiedIds),
      ];
      for (const id of allIds) {
        const item = state.items.find((it) => it.id === id);
        if (!item) continue;

        for (const col of state.columns) {
          if (col.type === 'detail') continue;
          if (col.editable === false) continue;
          if (!canEditField(item, col, state.permissionMode, state.resourcePermissions)) {
            continue;
          }

          const err = validateField(
            col,
            (item as Record<string, unknown>)[String(col.key)],
            item as Record<string, unknown>,
          );
          if (err) {
            validationErrors.push(`${col.label}: ${err}`);
            break;
          }
        }
      }

      if (validationErrors.length > 0) {
        set({
          saving: false,
          saveError: `${validationErrors.length} ردیف خطا دارد. اولین خطا: ${validationErrors[0]}`,
        });
        return;
      }

      // ═══════ ۱. اجرای strategy ═══════
      const result = await strategy({
        api: state.api,
        apiOptions: state.apiOptions,
        items: state.items,
        initialItems: state.initialItems,
        newItemIds: state.newItemIds,
        modifiedIds: state.modifiedIds,
        deletedIds: state.deletedIds,
        mapToCreate: state.mapToCreate,
        mapToUpdate: state.mapToUpdate,
      });

      // ─── offline ───
      if (result.offlineQueued) {
        set({
          saving: false,
          successMessage: 'ارتباط قطع است. تغییرات در صف ذخیره شد.',
        });
        setTimeout(() => {
          if (get().successMessage?.startsWith('ارتباط قطع')) {
            set({ successMessage: null });
          }
        }, 4000);
        return;
      }

      if (result.errors.length > 0) {
        set({ saving: false, saveError: result.errors.join('؛ ') });
        return;
      }

      // ═══════ ۲. sync relations ═══════
      const relationCols = state.columns.filter(
        (c) => c.type === 'relation' && c.relationConfig?.associationApi,
      );
      const itemResults = result.itemResults ?? {};

      if (relationCols.length > 0) {
        const syncTasks: Promise<void>[] = [];

        // ۲.۱ modifiedها
        for (const id of Array.from(state.modifiedIds)) {
          const item = state.items.find((it) => it.id === id);
          if (!item) continue;

          for (const col of relationCols) {
            const ids = (item as any)[String(col.key)];
            if (!Array.isArray(ids)) continue;

            const direction = col.relationConfig!.direction ?? 'rights';
            const api = col.relationConfig!.associationApi;
            const syncFn = direction === 'lefts' ? api.syncLefts : api.syncRights;

            syncTasks.push(
              syncFn(
                id,
                ids.map((x: string) => ({ id: x, description: null })),
              )
                .then(() => {})
                .catch((e) => {
                  console.error(
                    `[saveSlice] sync ${String(col.key)} for ${id}:`,
                    e,
                  );
                }),
            );
          }
        }

        // ۲.۲ newها (tempId → realId)
        for (const [tempId, realId] of Object.entries(itemResults)) {
          if (!realId || realId === tempId) continue;

          const item = state.items.find((it) => it.id === tempId);
          if (!item) continue;

          for (const col of relationCols) {
            const ids = (item as any)[String(col.key)];
            if (!Array.isArray(ids)) continue;

            const direction = col.relationConfig!.direction ?? 'rights';
            const api = col.relationConfig!.associationApi;
            const syncFn = direction === 'lefts' ? api.syncLefts : api.syncRights;

            syncTasks.push(
              syncFn(
                String(realId),
                ids.map((x: string) => ({ id: x, description: null })),
              )
                .then(() => {})
                .catch((e) => {
                  console.error(
                    `[saveSlice] sync ${String(col.key)} for ${realId}:`,
                    e,
                  );
                }),
            );
          }
        }

        await Promise.all(syncTasks);
      }

      // ═══════ ۳. fetchData ═══════
      const { pagination } = get();
      if (pagination?.mode === 'server') {
        const targetPageIndex = pagination.pageIndex;
        await get().fetchData();
        for (let i = 1; i <= targetPageIndex; i++) {
          await get().loadMore();
        }
      } else {
        await get().fetchData();
      }

      // ═══════ ۴. cleanup + success ═══════
      set({
        saving: false,
        successMessage: `${result.createdCount} جدید و ${result.updatedCount} تغییر ذخیره شد.`,
        newItemIds: new Set(),
        modifiedIds: new Set(),
        deletedIds: new Set(),
      });

      setTimeout(() => {
        if (get().successMessage) set({ successMessage: null });
      }, 4000);
    } catch (err: any) {
      set({ saving: false, saveError: err?.message ?? 'خطا در ذخیره' });
    }
  },

  clearSuccessMessage: () => set({ successMessage: null }),
});