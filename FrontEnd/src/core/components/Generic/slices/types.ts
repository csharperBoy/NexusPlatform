import type { CrudApi } from '../api/types';
import type { CrudApiOptions } from '../api/apiOptions';
import type {
  BaseEntity,
  HierarchicalEntity,
  SelectionListDto,
} from '../api/entities';
import type { ColumnDef } from '../domain/columns/types';
import type { DepthInfo } from '../domain/tree/depth';
import type { DropCheckResult } from '../domain/tree/drop';

// ─── Core (config ثابت) ─────────────────────────────────
export interface CrudSliceCore<TDto, TCreateCmd, TUpdateCmd, TSearchReq> {
  api: CrudApi<TDto, TCreateCmd, TUpdateCmd, TSearchReq>;
  apiOptions?: CrudApiOptions;
  columns: ColumnDef<TDto>[];
  mapToCreate?: (item: TDto) => TCreateCmd;
  mapToUpdate?: (item: TDto) => TUpdateCmd;
  /** مقادیر پیش‌فرض برای draft جدید (add mode) */
  getCreateDefaults?: () => Record<string, unknown>;
}

// ─── Data ───────────────────────────────────────────────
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

// ─── SelectionLists ─────────────────────────────────────
export interface SelectionListsSlice {
  selectionLists: Record<string, SelectionListDto[]>;
  setSelectionList: (key: string, list: SelectionListDto[]) => void;
  setSelectionLists: (lists: Record<string, SelectionListDto[]>) => void;
}

// ─── Filters ────────────────────────────────────────────
export interface FiltersSlice {
  globalSearch: string;
  columnFilters: Record<string, string>;
  setGlobalSearch: (q: string) => void;
  setColumnFilter: (columnKey: string, value: string) => void;
  clearFilters: () => void;
}

// ─── Editing ────────────────────────────────────────────
export interface EditingSlice<TDto extends BaseEntity> {
  newItemIds: Set<string>;
  modifiedIds: Set<string>;
  deletedIds: Set<string>;
  /** شناسه‌ی ردیفی که در حالت ویرایش inline است (فقط یکی) */
  editingRowId: string | null;

  setField: (id: string, field: string, value: unknown) => void;
  resetChanges: () => void;

  addRowInline: () => string;
  discardNewRow: (id: string) => void;

  openRowEdit: (id: string) => void;
  commitRowEdit: () => void;
  cancelRowEdit: () => void;
}

// ─── Selection ──────────────────────────────────────────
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

// ─── Delete ─────────────────────────────────────────────
export interface DeleteTarget<TDto> {
  item: TDto;
  title: string;
  isModified: boolean;
}

export interface DeleteSlice<TDto extends BaseEntity> {
  deleteTarget: DeleteTarget<TDto> | null;
  isDeleting: boolean;
  deleteError: string | null;

  openDeleteModal: (item: TDto, title?: string) => void;
  closeDeleteModal: () => void;
  confirmDelete: () => Promise<void>;
}

// ─── Save ───────────────────────────────────────────────
export interface SaveSlice {
  saving: boolean;
  saveError: string | null;
  successMessage: string | null;

  runSave: () => Promise<void>;
  clearSuccessMessage: () => void;
}

// ─── Pagination ─────────────────────────────────────────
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

// ─── Form ───────────────────────────────────────────────
export type FormMode = 'closed' | 'add' | 'edit';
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
  closeForm: () => void;
  setFormPresentation: (p: FormPresentation) => void;
  submitForm: (data: Record<string, unknown>) => Promise<void>;
}
// ─── Tree ───────────────────────────────────────────────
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

  /** بررسی می‌کند که آیا انتقال مجاز است */
  canMoveNodes: (ids: string[], targetParentId: string | null) => DropCheckResult;

  /** انتقال می‌دهد اگر مجاز باشد */
  moveNodes: (ids: string[], targetParentId: string | null) => DropCheckResult;

  /** ساخت فرزند جدید در محل. اگر مجاز نبود، null برمی‌گرداند */
  addChild: (parentId: string | null) => string | null;

  /** حذف پیش‌نویس (فرزندان ذخیره‌شده به ریشه منتقل می‌شوند) */
  discardNew: (id: string) => void;
}