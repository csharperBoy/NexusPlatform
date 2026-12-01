import React, { type ReactNode } from 'react';
import type { StoreApi } from 'zustand';
import { CrudContext } from './CrudContext';

interface CrudProviderProps<TState> {
  store: StoreApi<TState>;
  children: ReactNode;
}

export function CrudProvider<TState>({ store, children }: CrudProviderProps<TState>) {
  return (
    <CrudContext.Provider value={store as StoreApi<unknown>}>
      {children}
    </CrudContext.Provider>
  );
}