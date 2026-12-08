/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · delete-confirmation, bulk-delete
 * LAYER    · slices
 * ────────────────────────────────────────────────────────────
 */
import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { DeleteSlice } from './types';
import type { CrudBaseState } from './storeType';
import { canDeleteRow } from '../domain/permissions/checks';

export const createDeleteSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  DeleteSlice<TDto>
> => (set, get) => ({
  deleteTarget: null,
  isDeleting: false,
  deleteError: null,
  bulkDeleteOpen: false,
  isBulkDeleting: false,
  bulkDeleteError: null,

  openDeleteModal: (item, title) => {
    set({
      deleteTarget: {
        item,
        title: title ?? String(item.id),
        isModified: get().modifiedIds.has(item.id),
      },
      deleteError: null,
    });
  },

  closeDeleteModal: () => {
    if (get().isDeleting) return;
    set({ deleteTarget: null });
  },

  confirmDelete: async () => {
    const target = get().deleteTarget;
    if (!target) return;
    set({ isDeleting: true, deleteError: null });
    try {
      const { api, apiOptions } = get();
      await api.delete(target.item.id, undefined, apiOptions);
      set((s) => {
        const nextSelected = new Set(s.selectedIds);
        nextSelected.delete(target.item.id);
        return {
          items: s.items.filter((it) => it.id !== target.item.id),
          initialItems: s.initialItems.filter((it) => it.id !== target.item.id),
          selectedIds: nextSelected,
          deleteTarget: null,
          isDeleting: false,
          successMessage: `«${target.title}» حذف شد.`,
        };
      });
      setTimeout(() => {
        if (get().successMessage?.startsWith('«')) set({ successMessage: null });
      }, 4000);
    } catch (err: any) {
      set({
        isDeleting: false,
        deleteError: err?.message ?? 'خطا در حذف',
        deleteTarget: null,
      });
    }
  },

  openBulkDeleteModal: () => {
    if (get().selectedIds.size === 0) return;
    set({ bulkDeleteOpen: true, bulkDeleteError: null });
  },

  closeBulkDeleteModal: () => {
    if (get().isBulkDeleting) return;
    set({ bulkDeleteOpen: false });
  },

  confirmBulkDelete: async () => {
    const state = get();
    const { selectedIds, items, permissionMode, resourcePermissions } = state;
    if (selectedIds.size === 0) return;

    // فیلتر بر اساس permission
    const deletableIds = Array.from(selectedIds).filter((id) => {
      const item = items.find((it) => it.id === id);
      if (!item) return false;
      return canDeleteRow(item, permissionMode, resourcePermissions);
    });

    if (deletableIds.length === 0) {
      set({
        isBulkDeleting: false,
        bulkDeleteOpen: false,
        bulkDeleteError: 'هیچ ردیفی قابل حذف نیست.',
      });
      return;
    }

    set({ isBulkDeleting: true, bulkDeleteError: null });

    try {
      const { api, apiOptions } = get();
      await api.batchDelete(deletableIds, undefined, apiOptions);

      const deletableSet = new Set(deletableIds);
      set((s) => ({
        items: s.items.filter((it) => !deletableSet.has(it.id)),
        initialItems: s.initialItems.filter((it) => !deletableSet.has(it.id)),
        selectedIds: new Set(),
        lastSelectedId: null,
        bulkDeleteOpen: false,
        isBulkDeleting: false,
        successMessage: `${deletableIds.length} ردیف حذف شد.`,
      }));
      setTimeout(() => {
        if (get().successMessage?.endsWith('حذف شد.')) set({ successMessage: null });
      }, 4000);
    } catch (err: any) {
      set({
        isBulkDeleting: false,
        bulkDeleteError: err?.message ?? 'خطا در حذف گروهی',
      });
    }
  },
});