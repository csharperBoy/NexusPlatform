import { useShallow } from 'zustand/react/shallow';
import { useCrudStore } from '../store/useCrudStore';
import type { PermissionsSlice } from '../slices/types';

export function useCrudPermissions<C, U, S = unknown>() {
  return useCrudStore<PermissionsSlice, PermissionsSlice>(
    useShallow((s) => ({
      resourcePermissions: s.resourcePermissions,
      fetchResourcePermissions: s.fetchResourcePermissions,
    })),
  );
}