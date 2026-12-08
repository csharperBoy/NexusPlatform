import { createStore } from 'zustand/vanilla';
import type { StoreApi } from 'zustand';
import type { BaseEntity, SelectionListDto } from '../api/entities';
import type { CrudApi } from '../api/types';
import type { CrudApiOptions } from '../api/apiOptions';
import type { ColumnDef } from '../domain/columns/types';
import type { SaveStrategy } from '../domain/save/types';
import type { PermissionMode } from '../domain/permissions/checks';
import { createFlatSaveStrategy } from '../domain/save/strategies/flat';
import { computeModifiedIds } from '../domain/diff/modified';
import type { FlatStoreState } from '../slices/storeType';
import type { PaginationState, SelectionMode } from '../slices/types';
import {
  createDataSlice,
  createSelectionListsSlice,
  createFiltersSlice,
  createEditingSlice,
  createPermissionsSlice,
  createSelectionSlice,
  createDeleteSlice,
  createSaveSlice,
  createPaginationSlice,
  createFormSlice,
  createSortingSlice,
  createExcelSlice,     
} from '../slices';

export interface FlatStoreConfig<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> {
  api: CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  columns: ColumnDef<TDto>[];
  apiOptions?: CrudApiOptions;
  mapToCreate?: (item: TDto) => TCreateCmd;
  mapToUpdate?: (item: TDto) => TUpdateCmd;
  saveStrategy?: SaveStrategy<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  initialPagination?: PaginationState | null;
  selectionMode?: SelectionMode;
  selectionApis?: Record<string, () => Promise<SelectionListDto[]>>;
  getCreateDefaults?: () => Record<string, unknown>;
  permissionMode?: PermissionMode;
 
  excelMatchKey?: string;
  excelParentHeader?: string;
  excelExportFilename?: string;
  autoFetch?: boolean;
}

export type FlatStoreInstance<TDto extends BaseEntity, TCreateCmd, TUpdateCmd, TSearchReq = unknown> =
  StoreApi<FlatStoreState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>>;

export function createFlatStore<TDto extends BaseEntity, TCreateCmd, TUpdateCmd, TSearchReq = unknown>(
  config: FlatStoreConfig<TDto, TCreateCmd, TUpdateCmd, TSearchReq>,
): FlatStoreInstance<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  const strategy = config.saveStrategy ?? createFlatSaveStrategy<TDto, TCreateCmd, TUpdateCmd, TSearchReq>();

  const store = createStore<FlatStoreState<TDto, TCreateCmd, TUpdateCmd, TSearchReq>>()((set, get, api) => {
    const s = set as any;
    const g = get as any;
    const a = api as any;
    return {
      api: config.api,
      apiOptions: config.apiOptions,
      columns: config.columns,
      mapToCreate: config.mapToCreate,
      mapToUpdate: config.mapToUpdate,
      getCreateDefaults: config.getCreateDefaults,
      permissionMode: config.permissionMode ?? 'off',
       // ─── NEW:
      excelMatchKey: config.excelMatchKey,
      excelParentHeader: config.excelParentHeader,
      excelExportFilename: config.excelExportFilename,

      ...createDataSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createSelectionListsSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createFiltersSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createEditingSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createPermissionsSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createSortingSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),      
      ...createExcelSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a), 
      ...createSelectionSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>({ mode: config.selectionMode ?? 'multi' })(s, g, a),
      ...createDeleteSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),
      ...createSaveSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>(strategy)(s, g, a),
      ...createPaginationSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>(config.initialPagination ?? null)(s, g, a),
      ...createFormSlice<TDto, TCreateCmd, TUpdateCmd, TSearchReq>()(s, g, a),

    };
  });

  store.subscribe((state, prev) => {
    const changed = state.items !== prev.items || state.initialItems !== prev.initialItems || state.newItemIds !== prev.newItemIds;
    if (!changed) return;
    const next = computeModifiedIds(state.items, state.initialItems, state.newItemIds);
    if (!setEqual(state.modifiedIds, next)) store.setState({ modifiedIds: next });
  });

  if (config.selectionApis) {
    Promise.all(
      Object.entries(config.selectionApis).map(async ([key, fetcher]) => {
        try { const data = await fetcher(); return { key, data }; }
        catch (e) { console.error(`selection list "${key}" failed`, e); return { key, data: [] as SelectionListDto[] }; }
      }),
    ).then((results) => {
      const lists: Record<string, SelectionListDto[]> = {};
      results.forEach((r) => { lists[r.key] = r.data; });
      store.setState({ selectionLists: lists });
    });
  }

  store.getState().fetchResourcePermissions().catch(() => {});

  if (config.autoFetch !== false) store.getState().fetchData().catch(console.error);

  return store;
}

function setEqual<T>(a: Set<T>, b: Set<T>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}