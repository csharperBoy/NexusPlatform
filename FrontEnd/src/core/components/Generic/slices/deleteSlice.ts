import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { DeleteSlice } from './types';
import type { CrudBaseState } from './storeType';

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
        if (get().successMessage?.startsWith(`«${target.title}»`)) {
          set({ successMessage: null });
        }
      }, 4000);
    } catch (err: any) {
      set({
        isDeleting: false,
        deleteError: err?.message ?? 'خطا در حذف',
        deleteTarget: null,
      });
    }
  },
});