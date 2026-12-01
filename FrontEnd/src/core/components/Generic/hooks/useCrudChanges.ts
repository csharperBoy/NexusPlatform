import { useShallow } from 'zustand/react/shallow';
import { useCrudStore } from '../store/useCrudStore';

interface ChangesInfo {
  hasChanges: boolean;
  newCount: number;
  modifiedCount: number;
  deletedCount: number;
  totalCount: number;
}

export function useCrudChanges<C = unknown, U = unknown, S = unknown>() {
  return useCrudStore<
    {
      modifiedIds: Set<string>;
      newItemIds: Set<string>;
      deletedIds: Set<string>;
    },
    ChangesInfo
  >(
    useShallow((s) => ({
      hasChanges:
        s.modifiedIds.size > 0 || s.newItemIds.size > 0 || s.deletedIds.size > 0,
      newCount: s.newItemIds.size,
      modifiedCount: s.modifiedIds.size,
      deletedCount: s.deletedIds.size,
      totalCount: s.modifiedIds.size + s.newItemIds.size + s.deletedIds.size,
    })),
  );
}