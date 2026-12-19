import type {BaseEntity, HierarchicalEntity, CrudApi as _Api, CrudApiOptions as _Opt , CrudApi, CrudApiOptions, ResourcePermissions, SelectionListDto } from '../api';
import type { ColumnDef,DepthInfo,DropCheckResult ,PermissionMode} from '../domain';

export type { PermissionMode };

// ─── Core ──────────────────────────────────────────────
export interface CrudSliceCore<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  api: _Api<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  apiOptions?: _Opt;
  columns: ColumnDef<TDto>[];
  mapToCreate?: (item: TDto) => TCreateCmd;
  mapToUpdate?: (item: TDto) => TUpdateCmd;
  getCreateDefaults?: () => Record<string, unknown>;
  permissionMode: PermissionMode;

  excelMatchKey?: string;       
  excelParentHeader?: string;    
  excelExportFilename?: string;  
}

// ─── Data ──────────────────────────────────────────────
export interface DataSlice<TDto extends BaseEntity> {
  items: TDto[];
  initialItems: TDto[];
  totalCount: number;
  isLoading: boolean;
  error: string | null;

  fetchData: (opts?: _Opt) => Promise<void>;
  loadMore: (opts?: _Opt) => Promise<void>;   // ← NEW
  setItems: (updater: TDto[] | ((prev: TDto[]) => TDto[])) => void;
  setInitialItems: (items: TDto[]) => void;
  resetToInitial: () => void;
  clearError: () => void;  
  refresh: (opts?: _Opt) => Promise<void>;  
}

// ─── SelectionLists ────────────────────────────────────
export interface SelectionListsSlice {
  selectionLists: Record<string, SelectionListDto[]>;
  setSelectionList: (key: string, list: SelectionListDto[]) => void;
  setSelectionLists: (lists: Record<string, SelectionListDto[]>) => void;
}

// ─── Filters ───────────────────────────────────────────
export interface FiltersSlice {
  globalSearch: string;
  columnFilters: Record<string, string>;
  serverFilterValues: Record<string, unknown>;

  setGlobalSearch: (q: string) => void;
  setColumnFilter: (columnKey: string, value: string) => void;
  setServerFilter: (key: string, value: unknown) => void;
  setServerFilters: (values: Record<string, unknown>) => void;   // ← NEW
  clearFilters: () => void;
}

// ─── Editing ───────────────────────────────────────────
export interface EditingSlice<TDto extends BaseEntity> {
  newItemIds: Set<string>;
  modifiedIds: Set<string>;
  deletedIds: Set<string>;
  editingRowId: string | null;
  setField: (id: string, field: string, value: unknown) => void;
  resetChanges: () => void;
  addRowInline: () => string | null;
  discardNewRow: (id: string) => void;
  openRowEdit: (id: string) => void;
  commitRowEdit: () => void;
  cancelRowEdit: () => void;
}

// ─── Permissions ───────────────────────────────────────
export interface PermissionsSlice {
  resourcePermissions: ResourcePermissions | null;
  fetchResourcePermissions: () => Promise<void>;
}

// ─── Selection ─────────────────────────────────────────
export type SelectionMode = 'single' | 'multi';
export interface SelectionSlice {
  selectedIds: Set<string>;
  lastSelectedId: string | null;
  setSelectedIds: (ids: Set<string>) => void;
  clearSelection: () => void;
  toggleSelection: (id: string) => void;
  selectOnly: (id: string) => void;
  selectRange: (fromId: string, toId: string, orderedIds: string[]) => void;
}

// ─── Delete ────────────────────────────────────────────
export interface DeleteTarget<TDto> {
  item: TDto;
  title: string;
  isModified: boolean;
}
export interface DeleteSlice<TDto extends BaseEntity> {
  deleteTarget: DeleteTarget<TDto> | null;
  isDeleting: boolean;
  deleteError: string | null;

  bulkDeleteOpen: boolean;
  isBulkDeleting: boolean;
  bulkDeleteError: string | null;

  openDeleteModal: (item: TDto, title?: string) => void;
  closeDeleteModal: () => void;
  confirmDelete: () => Promise<void>;

  openBulkDeleteModal: () => void;
  closeBulkDeleteModal: () => void;
  confirmBulkDelete: () => Promise<void>;
}

// ─── Save ──────────────────────────────────────────────
export interface SaveSlice {
  saving: boolean;
  saveError: string | null;
  successMessage: string | null;
  runSave: () => Promise<void>;
  clearSuccessMessage: () => void;
}

// ─── Pagination ────────────────────────────────────────
export type PaginationMode = 'client' | 'server';
export interface PaginationState {
  pageIndex: number;
  pageSize: number;
  totalCount: number;
  mode: PaginationMode;
}
export interface PaginationSlice {
  pagination: PaginationState | null;
  setPagination: (partial: Partial<PaginationState> | null) => void;
}

// ─── Form ──────────────────────────────────────────────
export type FormMode = 'closed' | 'add' | 'edit' | 'view';
export type FormPresentation = 'modal' | 'page';
export interface FormSlice<TDto extends BaseEntity> {
  formMode: FormMode;
  formTarget: TDto | null;
  formParentId: string | null;
  formPresentation: FormPresentation;
  isFormSaving: boolean;
  formError: string | null;

  openAddForm: (opts?: {
    parentId?: string | null;
    presentation?: FormPresentation;
    initialValues?: Record<string, unknown>;
  }) => void;
  openEditForm: (item: TDto, opts?: { presentation?: FormPresentation }) => void;
  openViewForm: (item: TDto, opts?: { presentation?: FormPresentation }) => void;   // ← NEW
  closeForm: () => void;
  setFormPresentation: (p: FormPresentation) => void;
  submitForm: (
  data: Record<string, unknown>,
  pendingDetails?: Record<string, any[]>,
) => Promise<void>;
}

// ─── Tree ──────────────────────────────────────────────
export interface TreeSlice<TDto extends HierarchicalEntity> {
  expandedIds: Set<string>;
  draggedIds: string[];
  dragOverId: string | null;
  isOverRootZone: boolean;
  depthInfo: DepthInfo | null;
  maxDepth?: number;
  toggleExpand: (id: string) => void;
  setExpanded: (id: string, expanded: boolean) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setDraggedIds: (ids: string[]) => void;
  setDragOverId: (id: string | null) => void;
  setIsOverRootZone: (v: boolean) => void;
  canMoveNodes: (ids: string[], targetParentId: string | null) => DropCheckResult;
  moveNodes: (ids: string[], targetParentId: string | null) => DropCheckResult;
  addChild: (parentId: string | null) => string | null;
  discardNew: (id: string) => void;
}

export type SortDirection = 'asc' | 'desc';

export interface SortState {
  key: string | null;
  direction: SortDirection;
}

export interface SortingSlice {
  sortState: SortState;
  setSort: (key: string, direction: SortDirection) => void;
  toggleSort: (key: string) => void;
  clearSort: () => void;
}

export interface ExcelSlice<TDto extends BaseEntity> {
  isImporting: boolean;
  isExporting: boolean;
  excelError: string | null;
  excelSuccessMessage: string | null;

  importFromExcel: (file: File) => Promise<void>;
  exportToExcel: (items: TDto[], filenameOverride?: string) => Promise<void>;
  downloadExcelTemplate: (filenameOverride?: string) => void;
  clearExcelMessages: () => void;
}