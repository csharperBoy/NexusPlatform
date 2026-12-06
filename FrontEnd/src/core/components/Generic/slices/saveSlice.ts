import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { SaveSlice } from './types';
import type { CrudBaseState } from './storeType';
import type { SaveStrategy } from '../domain/save/types';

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

      if (result.offlineQueued) {
        set({
          saving: false,
          successMessage:
            'ارتباط قطع است. تغییرات در صف ذخیره شد. پس از اتصال، صفحه را reload کنید.',
        });
      } else if (result.errors.length > 0) {
        set({
          saving: false,
          saveError: result.errors.join('؛ '),
        });
         } else {
        await get().fetchData();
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
      }
    } catch (err: any) {
      set({ saving: false, saveError: err?.message ?? 'خطا در ذخیره' });
    }
  },

  clearSuccessMessage: () => set({ successMessage: null }),
});