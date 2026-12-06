import type { StateCreator } from 'zustand';
import type { BaseEntity } from '../api/entities';
import type { PermissionsSlice } from './types';
import type { CrudBaseState } from './storeType';

export const createPermissionsSlice = <
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>(): StateCreator<
  CrudBaseState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
  [],
  [],
  PermissionsSlice
> => (set, get) => ({
  resourcePermissions: null,

  fetchResourcePermissions: async () => {
    const { api, apiOptions } = get();
    try {
      if (api.getResourcePermissions) {
        const rp = await api.getResourcePermissions(apiOptions);
        set({ resourcePermissions: rp });
      } else {
        set({ resourcePermissions: { canCreate: true, canRead: true, canUpdate: true, canDelete: true } });
      }
    } catch {
      set({ resourcePermissions: { canCreate: true, canRead: true, canUpdate: true, canDelete: true } });
    }
  },
});