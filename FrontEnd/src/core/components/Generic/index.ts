// API
export * from './api/entities';
export * from './api/apiOptions';
export type * from './api/types';
export { createCrudApi, type CrudApiConfig } from './api/createCrudApi';

// Domain (types عمومی)
export type { ColumnDef, ColumnType, ValueType } from './domain/columns/types';
export type {
  FlattenedNode,
  DepthInfo,
  SaveStrategy,
  SaveResult,
} from './domain';

// Store
export { CrudProvider } from './store/CrudProvider';
export { useCrudStore } from './store/useCrudStore';
export { createFlatStore, type FlatStoreConfig } from './store/createFlatStore';
export { createTreeStore, type TreeStoreConfig } from './store/createTreeStore';

// Hooks
export * from './hooks';

// Types
export type {
  ServerFilterDef,
  ServerFilterType,
  ServerFilterValues,
} from './types/serverFilters';
export type {
  FormRenderContext,
  FormRenderer,
} from './types/formRender';   // ← NEW

// Templates
export {
  GenericCrudPage,
  type GenericCrudPageFeatures,
} from './templates/GenericCrudPage';
export {
  GenericTreeCrudPage,
  type GenericTreeCrudPageFeatures,
} from './templates/GenericTreeCrudPage';
export {
  GenericMasterDetailPage,
  type MasterDetailPaneConfig,
} from './templates/GenericMasterDetailPage';   // ← NEW

export { createMasterDetailApi, scopeMasterDetailApi, type MasterDetailApi } from './api';