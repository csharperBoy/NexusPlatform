import type { CrudApi } from '../api/types';
import type { CrudApiOptions } from '../api/apiOptions';
import type { BaseEntity } from '../api/entities';

// ─── Core: دسترسی به API ───────────────────────────────
export interface CrudSliceCore<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  api: CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  apiOptions?: CrudApiOptions;
}

// ─── Data: items و initialItems ────────────────────────
export interface DataSlice<TDto extends BaseEntity> {
  items: TDto[];
  initialItems: TDto[];
  isLoading: boolean;
  error: string | null;

  fetchData: (opts?: CrudApiOptions) => Promise<void>;
  setItems: (updater: TDto[] | ((prev: TDto[]) => TDto[])) => void;
  setInitialItems: (items: TDto[]) => void;
  resetToInitial: () => void;
  clearError: () => void;
}

// ─── SelectionLists: map از لیست‌های انتخابی ──────────
export interface SelectionListsSlice {
  selectionLists: Record<string, import('../api/entities').SelectionListDto[]>;
  setSelectionList: (key: string, list: import('../api/entities').SelectionListDto[]) => void;
  setSelectionLists: (lists: Record<string, import('../api/entities').SelectionListDto[]>) => void;
}

// ─── Filters: globalSearch + columnFilters ────────────
export interface FiltersSlice {
  globalSearch: string;
  columnFilters: Record<string, string>;

  setGlobalSearch: (q: string) => void;
  setColumnFilter: (columnKey: string, value: string) => void;
  clearFilters: () => void;
}