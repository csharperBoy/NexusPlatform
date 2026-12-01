import { useContext } from 'react';
import { useStore } from 'zustand';
import type { StoreApi } from 'zustand';
import { CrudContext } from './CrudContext';

export function useCrudStore<TState, TSelected>(
  selector: (state: TState) => TSelected,
): TSelected {
  const store = useContext(CrudContext) as StoreApi<TState> | null;
  if (!store) {
    throw new Error('useCrudStore must be used within a CrudProvider');
  }
  return useStore(store, selector);
}