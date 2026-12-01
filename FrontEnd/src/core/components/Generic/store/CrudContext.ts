import { createContext } from 'react';
import type { StoreApi } from 'zustand';

export const CrudContext = createContext<StoreApi<unknown> | null>(null);