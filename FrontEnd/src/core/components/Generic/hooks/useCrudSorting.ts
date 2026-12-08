import { useShallow } from 'zustand/react/shallow';
import { useCrudStore } from '../store/useCrudStore';
import type { SortingSlice } from '../slices/types';

export function useCrudSorting<C = unknown, U = unknown, S = unknown>() {
  return useCrudStore<SortingSlice, SortingSlice>(
    useShallow((s) => ({
      sortState: s.sortState,
      setSort: s.setSort,
      toggleSort: s.toggleSort,
      clearSort: s.clearSort,
    })),
  );
}