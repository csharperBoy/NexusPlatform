/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · generic-crud-page, tree-drag-drop, tree-expand-collapse,
 *            pagination-modes, server-side-filters, row-lock, permissions,
 *            form-modal, custom-form-renderers
 * LAYER    · templates
 * ────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCrudRelationData } from '../hooks';
import { useRelationFormValues } from '../hooks';
import { CrudPageShell } from '../ui/organisms/CrudPageShell';
import { CrudTableToolbar } from '../ui/organisms/CrudTableToolbar';
import { CrudSearchBar } from '../ui/molecules/CrudSearchBar';
import { CrudServerFilterBar } from '../ui/molecules/CrudServerFilterBar';
import { CrudExcelToolbar } from '../ui/organisms/CrudExcelToolbar';
import { isAnyFilterActive } from '../domain/filters/matches';
import { buildPreOrderList } from '../domain/tree/preOrder';
import { CrudRelationManagerModal } from '../ui/organisms/CrudRelationManagerModal';
import { canEditField } from '../domain';
import {
  CrudProvider,
  createTreeStore,
  type TreeStoreConfig,
  type TreeStoreInstance,
} from '../store';
import type { HierarchicalEntity } from '../api';
import { type ColumnDef, buildFieldPermissions, canCreateResource } from '../domain';
import type { ServerFilterDef } from '../types/serverFilters';
import type { FormRenderContext, FormRenderer } from '../types/formRender';
import {
  useCrudData,
  useCrudEditing,
  useCrudDelete,
  useCrudSave,
  useCrudFilters,
  useCrudForm,
  useCrudSelection,
  useCrudSelectionLists,
  useCrudChanges,
  useCrudPagination,
  useCrudPermissions,
  useCrudTree,
  useTreeRows,
} from '../hooks';
import { CrudTableShell } from '../ui/organisms/CrudTableShell';
import { CrudDeleteModal } from '../ui/organisms/CrudDeleteModal';
import { CrudFormModal } from '../ui/organisms/CrudFormModal';
import { CrudFormPageShell } from '../ui/organisms/CrudFormPageShell';
import { CrudPagination } from '../ui/organisms/CrudPagination';
import { RootDropZone } from '../ui/molecules/RootDropZone';
import { TreeRow } from '../ui/rows/TreeRow';
import { useCrudSorting, useUnsavedChangesGuard } from '../hooks';
import { CrudBulkDeleteModal } from '../ui/organisms/CrudBulkDeleteModal';
import { CrudNavigationBlocker } from '../ui/organisms/CrudNavigationBlocker';
import { useCrudExcel } from '../hooks';
import { CrudCellContentModal } from '../ui';
import { useCrudDetailData } from '../hooks';
import { CrudDetailManagerModal } from '../ui/organisms/CrudDetailManagerModal';
export interface GenericTreeCrudPageFeatures<TDto extends HierarchicalEntity = HierarchicalEntity> {
  enableAddAsRoot?: boolean;
  enableInlineAddChild?: boolean;
  enableEdit?: boolean;
  enableDelete?: boolean;
  enableDragDrop?: boolean;
  enableSearch?: boolean;
  enableColumnFilter?: boolean;
  enableStatusColumn?: boolean;
  enableExpandCollapseAll?: boolean;
  addMode?: 'modal' | 'inline' | 'page';
  editMode?: 'modal' | 'inline' | 'page';
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
  cellEditMode?: 'open' | 'locked';

  paginationMode?: 'client' | 'server' | 'infinite' | 'none';
  tableMaxHeight?: number | string;

  serverFilterDefs?: ServerFilterDef[];
  serverFilterMode?: 'auto' | 'manual';

  renderForm?: FormRenderer<TDto>;
  renderFormModal?: FormRenderer<TDto>;
  renderFormPage?: FormRenderer<TDto>;

    enableSort?: boolean;                  // ← NEW (پیش‌فرض: true)
  enableRefreshButton?: boolean;         // ← NEW (پیش‌فرض: true)
  enableBulkDelete?: boolean;            // ← NEW (پیش‌فرض: true)
  guardUnsavedChanges?: boolean;         // ← NEW (پیش‌فرض: true)
  
  
  enableExcelImport?: boolean;
  enableExcelExport?: boolean;
  enableExcelTemplate?: boolean;
  excelExportScope?: 'filtered' | 'all';

    enableView?: boolean;                   // پیش‌فرض: false
  viewPresentation?: 'modal' | 'page';    // پیش‌فرض: 'modal'
  renderView?: FormRenderer<TDto>;        // اختیاری

  // ─── Double-click (NEW) ───
    rowDoubleClickAction?: 'edit' | 'view' | 'auto' | 'none';
}

interface GenericTreeCrudPageProps<
  TDto extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> {
  title: string;
  columns: ColumnDef<TDto>[];
  storeConfig: Omit<TreeStoreConfig<TDto, TCreateCmd, TUpdateCmd, TSearchReq>, 'columns'>;
  sortChildren?: (a: TDto, b: TDto) => number;
  pageFeatures?: GenericTreeCrudPageFeatures<TDto>;
}

export function GenericTreeCrudPage<
  TDto extends HierarchicalEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>({ title, columns, storeConfig, sortChildren, pageFeatures }: GenericTreeCrudPageProps<TDto, TCreateCmd, TUpdateCmd, TSearchReq>) {
  const storeRef = useRef<TreeStoreInstance<TDto, TCreateCmd, TUpdateCmd, TSearchReq> | null>(null);
  if (!storeRef.current) {
    const paginationMode: 'client' | 'server' | 'infinite' | 'none' =
      pageFeatures?.paginationMode ??
      (storeConfig.initialPagination
        ? storeConfig.initialPagination.mode === 'server'
          ? 'server'
          : 'client'
        : 'none');

    let initialPagination = storeConfig.initialPagination;
    if (paginationMode === 'none') initialPagination = null;
    else if (paginationMode === 'client') {
      initialPagination = initialPagination
        ? { ...initialPagination, mode: 'client' }
        : { pageIndex: 0, pageSize: 20, totalCount: 0, mode: 'client' };
    } else {
      initialPagination = initialPagination
        ? { ...initialPagination, mode: 'server' }
        : { pageIndex: 0, pageSize: 20, totalCount: 0, mode: 'server' };
    }

    storeRef.current = createTreeStore<TDto, TCreateCmd, TUpdateCmd, TSearchReq>({
      ...storeConfig,
      columns,
      initialPagination,
    });
  }

  return (
    <CrudProvider store={storeRef.current}>
      <TreePageBody title={title} columns={columns} sortChildren={sortChildren} pageFeatures={pageFeatures} />
    </CrudProvider>
  );
}

interface TreePageBodyProps<TDto extends HierarchicalEntity> {
  title: string;
  columns: ColumnDef<TDto>[];
  sortChildren?: (a: TDto, b: TDto) => number;
  pageFeatures?: GenericTreeCrudPageFeatures<TDto>;
}

function TreePageBody<TDto extends HierarchicalEntity>({
  title,
  columns,
  sortChildren,
  pageFeatures,
}: TreePageBodyProps<TDto>) {
  const {
    enableAddAsRoot = true,
    enableInlineAddChild = true,
    enableEdit = true,
    enableDelete = true,
    enableDragDrop = true,
    enableSearch = true,
    enableColumnFilter = true,
    enableStatusColumn = true,
    enableExpandCollapseAll = true,
    addMode = 'modal',
    editMode = 'modal',
    stickyAction,
    stickyActionWidth,
    cellEditMode = 'locked',
    paginationMode = 'none',
    tableMaxHeight,
    serverFilterDefs = [],
    serverFilterMode = 'auto',
    renderForm,
    renderFormModal,
    renderFormPage,
    
  enableSort = true,
  enableRefreshButton = true,
  enableBulkDelete = true,
  guardUnsavedChanges = true,

   enableExcelImport = false,
  enableExcelExport = false,
  enableExcelTemplate = false,
  excelExportScope = 'filtered',
   enableView = false,
    viewPresentation = 'modal',
    renderView,
    rowDoubleClickAction = 'none',
  } = pageFeatures ?? {};

const [cellModal, setCellModal] = useState<{ col: ColumnDef<TDto>; item: TDto } | null>(null);
const [relationModal, setRelationModal] = useState<{
  col: ColumnDef<TDto>;
  item: TDto;
} | null>(null);
const [detailModal, setDetailModal] = useState<{
  col: ColumnDef<TDto>;
  item: TDto;
} | null>(null);
  const {
    items, isLoading, error: dataError, permissionMode, hasMore, loadMore, fetchData,refresh
  } = useCrudData<TDto, any, any>();
  const {
    newItemIds, modifiedIds, setField, resetChanges,
    editingRowId, openRowEdit, commitRowEdit, cancelRowEdit,
  } = useCrudEditing<TDto, any, any>();
  const isRowUnlocked = useCallback(
  (item: TDto) => {
    return (
      cellEditMode === 'open' ||
      newItemIds.has(item.id) ||
      editingRowId === item.id
    );
  },
  [cellEditMode, newItemIds, editingRowId],
);
  const { selectedIds, lastSelectedId, toggleSelection, selectOnly, selectRange } = useCrudSelection<any, any>();
  const {
    globalSearch, columnFilters, serverFilterValues,
    setGlobalSearch, setColumnFilter, setServerFilter, setServerFilters, clearFilters,
  } = useCrudFilters<any, any>();
  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { saving, saveError, successMessage, runSave } = useCrudSave<any, any>();
  const {
    deleteTarget, isDeleting, deleteError,
    openDeleteModal, closeDeleteModal, confirmDelete,
  } = useCrudDelete<TDto, any, any>();
  const {
    formMode, formTarget, formParentId, formPresentation,
    isFormSaving, formError,
    openAddForm, openEditForm, openViewForm, closeForm, submitForm,
  } = useCrudForm<TDto, any, any>();
  const relationFormData = useRelationFormValues(formMode, formTarget, columns);

  const { hasChanges, newCount, modifiedCount } = useCrudChanges<any, any>();
  const { pagination, setPagination } = useCrudPagination<any, any>();
  const { resourcePermissions } = useCrudPermissions<any, any>();

  const {
    draggedIds, dragOverId, isOverRootZone, maxDepth,
    toggleExpand, expandAll, collapseAll,
    setDraggedIds, setDragOverId, setIsOverRootZone,
    canMoveNodes, moveNodes, addChild, discardNew, setExpanded,
  } = useCrudTree<TDto, any, any>();
const { sortState, toggleSort } = useCrudSorting<any, any>();
const {
  bulkDeleteOpen, isBulkDeleting, bulkDeleteError,
  openBulkDeleteModal, closeBulkDeleteModal, confirmBulkDelete,
} = useCrudDelete<TDto, any, any>();
  const handleView = useCallback(
    (item: TDto) => {
      openViewForm(item, { presentation: viewPresentation });
    },
    [openViewForm, viewPresentation],
  );

  const handleCellDoubleClick = useCallback(
    (col: ColumnDef<TDto>, item: TDto) => {
      setCellModal({ col, item });
    },
    [],
  );
  const handleOpenRelationManager = useCallback(
  (col: ColumnDef<TDto>, item: TDto) => {
    setRelationModal({ col, item });
  },
  [],
);
const handleOpenDetailManager = useCallback(
  (col: ColumnDef<TDto>, item: TDto) => {
    setDetailModal({ col, item });
  },
  [],
);
useUnsavedChangesGuard({
  hasChanges,
  enabled: guardUnsavedChanges,
});

    const rows = useTreeRows<TDto>(sortChildren);
  const tableColumns = useMemo(() => columns.filter((c) => !c.hideInTable), [columns]);
  const canCreate = canCreateResource(permissionMode, resourcePermissions);

  // ─── client pagination: slice کردن flatten rows ───
  const displayedRows = useMemo(() => {
    if (paginationMode === 'client' && pagination) {
      const start = pagination.pageIndex * pagination.pageSize;
      const end = start + pagination.pageSize;
      return rows.slice(start, end);
    }
    return rows;
  }, [rows, pagination, paginationMode]);

  
  // ─── relation enrichment ───
  const flatNodes = useMemo(
    () => displayedRows.map((r) => r.node),
    [displayedRows],
  );
const {
  enrichedItems: afterRelation,
  refresh: refreshRelationData,
} = useCrudRelationData(flatNodes, tableColumns);

const { enrichedItems, refresh: refreshDetailData } = useCrudDetailData(
  afterRelation,
  tableColumns,
);

const enrichedRows = useMemo(() => {
  const map = new Map(enrichedItems.map((it) => [it.id, it]));
  return displayedRows.map((r) => ({
    ...r,
    node: map.get(r.node.id) ?? r.node,
  }));
}, [displayedRows, enrichedItems]);
  const {
  isImporting, isExporting, excelError, excelSuccessMessage,
  importFromExcel, exportToExcel, downloadExcelTemplate,
} = useCrudExcel<TDto, any, any>();


  // ─── effect: refetch on page/filter change (server mode) ───
  const pageIndexForEffect = paginationMode === 'server' ? (pagination?.pageIndex ?? 0) : 0;
  const pageSizeForEffect = paginationMode === 'server' ? (pagination?.pageSize ?? 0) : 0;

  const isFirstFetchRef = useRef(true);
  useEffect(() => {
    if (isFirstFetchRef.current) { isFirstFetchRef.current = false; return; }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageIndexForEffect, pageSizeForEffect]);

  // ─── handlers ───
  const handleRowClick = useCallback(
    (e: React.MouseEvent, id: string) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.ctrlKey || e.metaKey) toggleSelection(id);
      else if (e.shiftKey && lastSelectedId) {
        const orderedIds = rows.map((r) => r.node.id);
        selectRange(lastSelectedId, id, orderedIds);
      } else selectOnly(id);
    },
    [rows, toggleSelection, lastSelectedId, selectRange, selectOnly],
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent, id: string) => {
      if (!enableDragDrop) return;
      const ids = selectedIds.has(id) ? Array.from(selectedIds) : [id];
      if (!selectedIds.has(id)) selectOnly(id);
      e.dataTransfer.setData('text/plain', JSON.stringify(ids));
      e.dataTransfer.effectAllowed = 'move';
      setDraggedIds(ids);
    },
    [enableDragDrop, selectedIds, selectOnly, setDraggedIds],
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent, targetId: string) => {
      if (!enableDragDrop || draggedIds.length === 0 || draggedIds.includes(targetId)) return;
      e.preventDefault();
      if (!canMoveNodes(draggedIds, targetId).valid) {
        e.dataTransfer.dropEffect = 'none';
        return;
      }
      e.dataTransfer.dropEffect = 'move';
      if (dragOverId !== targetId) setDragOverId(targetId);
    },
    [enableDragDrop, draggedIds, canMoveNodes, dragOverId, setDragOverId],
  );

  const handleDragLeave = useCallback(
    (id: string) => { if (dragOverId === id) setDragOverId(null); },
    [dragOverId, setDragOverId],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent, targetId: string) => {
      if (!enableDragDrop) return;
      e.preventDefault();
      if (draggedIds.length === 0) return;
      const check = moveNodes(draggedIds, targetId);
      if (!check.valid) {
        if (check.reason === 'maxDepth') alert(`حداکثر ${maxDepth ?? '—'} سطح مجاز است!`);
        else if (check.reason === 'cycle') alert('انتقال به زیرمجموعه‌های خودش مجاز نیست!');
      }
      setDraggedIds([]);
      setDragOverId(null);
    },
    [enableDragDrop, draggedIds, moveNodes, maxDepth, setDraggedIds, setDragOverId],
  );

  const handleDragEnd = useCallback(() => {
    setDraggedIds([]);
    setDragOverId(null);
    setIsOverRootZone(false);
  }, [setDraggedIds, setDragOverId, setIsOverRootZone]);

  const handleRootDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    if (draggedIds.length > 0) setIsOverRootZone(true);
  }, [draggedIds, setIsOverRootZone]);

  const handleRootDragLeave = useCallback(() => setIsOverRootZone(false), [setIsOverRootZone]);

  const handleRootDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsOverRootZone(false);
    if (draggedIds.length === 0) return;
    const check = moveNodes(draggedIds, null);
    if (!check.valid && check.reason === 'maxDepth') alert(`حداکثر ${maxDepth ?? '—'} سطح مجاز است!`);
    setDraggedIds([]);
    setDragOverId(null);
  }, [draggedIds, moveNodes, maxDepth, setDraggedIds, setDragOverId, setIsOverRootZone]);

const handleAddChild = useCallback(
  (parentId: string | null) => {
    if (!canCreate) {
      alert('دسترسی افزودن ندارید.');
      return;
    }
    const isTempParent = parentId != null && newItemIds.has(parentId);

    if (addMode === 'inline' || isTempParent) {
      const tempId = addChild(parentId);
      if (tempId === null) alert(`حداکثر ${maxDepth ?? '—'} سطح مجاز است!`);
    } else if (addMode === 'page') {
      openAddForm({ parentId, presentation: 'page' });
    } else {
      openAddForm({ parentId, presentation: 'modal' });
    }
  },
  [canCreate, addMode, addChild, openAddForm, maxDepth, newItemIds],
);

const handleEdit = useCallback(
  (item: TDto) => {
    if (editMode === 'inline') {
      openRowEdit(item.id);
    } else if (editMode === 'page') {
      openEditForm(item, { presentation: 'page' });
    } else {
      openEditForm(item, { presentation: 'modal' });
    }
  },
  [editMode, openRowEdit, openEditForm],
);

  const handleDelete = useCallback(
    (item: TDto) => {
      const displayTitle = String((item as any).title ?? (item as any).name ?? item.id);
      openDeleteModal(item, displayTitle);
    },
    [openDeleteModal],
  );

  const handleSubmit = useCallback(
    async (data: Record<string, unknown>) => {
      const parentId = formParentId;
      await submitForm(data);
      if (parentId) setExpanded(parentId, true);
    },
    [submitForm, formParentId, setExpanded],
  );

  // ─── form context ───
  
const formInitialValues = useMemo<Record<string, unknown> | undefined>(() => {
  if ((formMode === 'edit' || formMode === 'view') && formTarget) {
    return {
      ...(formTarget as unknown as Record<string, unknown>),
      ...(relationFormData ?? {}),
    };
  }
  if (formMode === 'add' && formParentId != null) {
    return { parentId: formParentId };
  }
  return undefined;
}, [formMode, formTarget, formParentId, relationFormData]);

  const fieldPermissions = useMemo(
    () =>
      (formMode === 'edit' || formMode === 'view') && formTarget
        ? buildFieldPermissions(formTarget, columns, permissionMode, resourcePermissions)
        : undefined,
    [formMode, formTarget, columns, permissionMode, resourcePermissions],
  );

  const formCtx = useMemo<FormRenderContext<TDto> | null>(() => {
    if (formMode === 'closed') return null;
    return {
      mode: formMode,
      formTarget,
      formParentId,
      initialValues: formInitialValues,
      fieldPermissions,
      columns,
      selectionLists,
      isSaving: isFormSaving,
      error: formError,
      onSubmit: handleSubmit,
      onCancel: closeForm,
    };
  }, [
    formMode, formTarget, formParentId, formInitialValues,
    fieldPermissions, columns, selectionLists, isFormSaving, formError, handleSubmit, closeForm,
  ]);

  const customFormBody = useMemo(() => {
    if (!formCtx) return undefined;
    if (formCtx.mode === 'view' && renderView) return renderView(formCtx);
    if (renderForm) return renderForm(formCtx);
    return undefined;
  }, [renderForm, renderView, formCtx]);

  const showActionsColumn = enableEdit || enableDelete;
  const displayError = dataError ?? saveError;

  // ─── Extras ───
const expandCollapseExtras = enableExpandCollapseAll ? (
  <div className="flex items-center gap-2 text-xs text-gray-500">
    <button
      type="button"
      onClick={expandAll}
      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600 dark:text-gray-300"
    >
      گسترش همه
    </button>
    <button
      type="button"
      onClick={collapseAll}
      className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600 dark:hover:bg-gray-600 dark:text-gray-300"
    >
      جمع‌کردن همه
    </button>
  </div>
) : undefined;


const excelToolbar = (enableExcelImport || enableExcelExport || enableExcelTemplate) ? (
  <CrudExcelToolbar
    enableImport={enableExcelImport}
    enableExport={enableExcelExport}
    enableTemplate={enableExcelTemplate}
    isImporting={isImporting}
    isExporting={isExporting}
    onImport={(file) => importFromExcel(file)}
    onExport={() => {
      const itemsToExport = excelExportScope === 'all'
        ? items
        : rows.map((r) => r.node);
      exportToExcel(itemsToExport);
    }}
    onDownloadTemplate={() => downloadExcelTemplate()}
  />
) : null;

const combinedExtras = (excelToolbar || expandCollapseExtras) ? (
  <div className="flex flex-wrap items-center gap-2">
    {excelToolbar}
    {expandCollapseExtras}
  </div>
) : undefined;

// ─── قبل از تعریف table ───
const beforeTable = enableDragDrop ? (
  <RootDropZone
    visible={draggedIds.length > 0}
    active={isOverRootZone}
    onDragOver={handleRootDragOver}
    onDragLeave={handleRootDragLeave}
    onDrop={handleRootDrop}
  />
) : undefined;

const handleExportExcel = () => {
  // ─── ۱. آیتم‌های پایه ───
  // - 'all' → همه (صرف‌نظر از فیلتر و expand/collapse)
  // - 'filtered' + فیلتر فعال → matched + ancestors (از rows)
  // - 'filtered' + بدون فیلتر → همه
  const baseItems = (() => {
    if (excelExportScope === 'all') return items;
    const hasFilter = isAnyFilterActive(globalSearch, columnFilters);
    if (!hasFilter) return items;
    return rows.map((r) => r.node);
  })();

  // ─── ۲. مرتب‌سازی depth-first (والد قبل از فرزندان) ───
  const orderedItems = buildPreOrderList(baseItems, sortChildren);

  exportToExcel(orderedItems);
};

const tableToolbar = (
  <CrudTableToolbar
    search={
      enableSearch ? (
        <CrudSearchBar value={globalSearch} onChange={setGlobalSearch} />
      ) : undefined
    }
    serverFilters={
      serverFilterDefs.length > 0 ? (
        <CrudServerFilterBar
          filters={serverFilterDefs}
          values={serverFilterValues}
          mode={serverFilterMode}
          onChange={setServerFilter}
          onApply={setServerFilters}
          onClear={clearFilters}
          selectionLists={selectionLists}
          isLoading={isLoading}
        />
      ) : undefined
    }
    onAdd={
      enableAddAsRoot && canCreate ? () => handleAddChild(null) : undefined
    }
    addLabel="افزودن ریشه"
    // ─── دکمه‌ی addInline در درخت وجود ندارد ───
    // inline add در درخت از ＋ روی هر ردیف است (enableInlineAddChild)
    onBulkDelete={
      enableBulkDelete && selectedIds.size > 0 ? openBulkDeleteModal : undefined
    }
    bulkDeleteCount={enableBulkDelete ? selectedIds.size : 0}
    isBulkDeleting={isBulkDeleting}
    onRefresh={enableRefreshButton ? () => refresh() : undefined}
    isRefreshing={isLoading}
    excel={
      enableExcelImport || enableExcelExport || enableExcelTemplate ? (
        <CrudExcelToolbar
          enableImport={enableExcelImport}
          enableExport={enableExcelExport}
          enableTemplate={enableExcelTemplate}
          isImporting={isImporting}
          isExporting={isExporting}
          onImport={(file) => importFromExcel(file)}
          onExport={handleExportExcel}
          onDownloadTemplate={() => downloadExcelTemplate()}
        />
      ) : undefined
    }
    extras={expandCollapseExtras}
  />
);

  const table = (
    <CrudTableShell<TDto>
      columns={tableColumns}
      rows={enrichedRows.map((r) => r.node)}
      getRowKey={(item) => item.id}
      isLoading={isLoading}
      emptyMessage="رکوردی یافت نشد."
      showColumnFilters={enableColumnFilter}
      columnFilters={columnFilters}
      onColumnFilterChange={setColumnFilter}
      showDragColumn={enableDragDrop}
      showStatusColumn={enableStatusColumn}
      showActionsColumn={showActionsColumn}
      stickyAction={stickyAction}
      stickyActionWidth={stickyActionWidth}
      maxHeight={tableMaxHeight}
      onEndReached={paginationMode === 'infinite' ? loadMore : undefined}
      hasMore={paginationMode === 'infinite' ? hasMore : undefined}
      loadingMode={paginationMode === 'infinite' ? 'append' : 'replace'}
      sortState={sortState}
      onSortClick={enableSort ? toggleSort : undefined}
      sortEnabled={enableSort}
      renderRow={(item, stickyLayout) => {
      const row = enrichedRows.find((r) => r.node.id === item.id);   {/* ← enrichedRows */}
        if (!row) return <tr key={item.id} />;
        return (
          <TreeRow<TDto>
            row={row}
            columns={tableColumns}
            selectionLists={selectionLists}
            showStatusColumn={enableStatusColumn}
            showActionsColumn={showActionsColumn}
            enableEdit={enableEdit}
            enableDelete={enableDelete}
            enableDragDrop={enableDragDrop}
            enableInlineAddChild={enableInlineAddChild && canCreate}
            isEditingRow={editingRowId === item.id}
            cellEditMode={cellEditMode}
            permissionMode={permissionMode}
            resourcePermissions={resourcePermissions}
            stickyLayout={stickyLayout}
            actionWidth={stickyActionWidth ?? 100}
            onFieldChange={setField}
            onRowClick={handleRowClick}
            onEdit={handleEdit}
            onCommitRowEdit={commitRowEdit}
            onCancelRowEdit={cancelRowEdit}
            onDelete={handleDelete}
            onToggleExpand={toggleExpand}
            onAddChild={handleAddChild}
            onDiscardNew={discardNew}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onDragEnd={handleDragEnd}
             enableView={enableView}
            rowDoubleClickAction={rowDoubleClickAction}
            onView={handleView}
            onCellDoubleClick={handleCellDoubleClick}
  onOpenRelationManager={handleOpenRelationManager}

          />
        );
      }}
    />
  );

  const footer =
    paginationMode !== 'none' && paginationMode !== 'infinite' && pagination ? (
      <CrudPagination pagination={pagination} onChange={setPagination} totalFiltered={rows.length} />
    ) : null;

  const modals = (
    <>
      {formMode !== 'closed' && formPresentation === 'modal' && formCtx && (
        renderFormModal ? (
          renderFormModal(formCtx)
        ) : (
          <CrudFormModal<TDto>
            open
            mode={formMode}
            columns={columns}
            selectionLists={selectionLists}
            initialValues={formInitialValues}
            fieldPermissions={fieldPermissions}
            isSaving={isFormSaving}
            error={formError}
            onSubmit={handleSubmit}
            onClose={closeForm}
            formBody={customFormBody}
          />
        )
      )}
      {relationModal && (
        <CrudRelationManagerModal<TDto>
          open
          parentTitle={String(
            (relationModal.item as any).title ??
              (relationModal.item as any).name ??
              relationModal.item.id,
          )}
          col={relationModal.col}
          selectionLists={selectionLists}
          editable={
            canEditField(
              relationModal.item,
              relationModal.col,
              permissionMode,
              resourcePermissions,
            ) && isRowUnlocked(relationModal.item)
          }
          parentId={relationModal.item.id}
          onSynced={refreshRelationData}
          onClose={() => setRelationModal(null)}
        />
      )}
      {detailModal && (
        <CrudDetailManagerModal<TDto>
          open
          parentId={detailModal.item.id}
          parentTitle={String(
            (detailModal.item as any).title ??
              (detailModal.item as any).name ??
              detailModal.item.id,
          )}
          col={detailModal.col}
          selectionLists={selectionLists}
          editable={
            canEditField(
              detailModal.item,
              detailModal.col,
              permissionMode,
              resourcePermissions,
            ) && isRowUnlocked(detailModal.item)
          }
          onClose={() => setDetailModal(null)}
          onChanged={() => refreshDetailData()}
        />
      )}
      <CrudBulkDeleteModal
        open={bulkDeleteOpen}
        count={selectedIds.size}
        isDeleting={isBulkDeleting}
        error={bulkDeleteError}
        onCancel={closeBulkDeleteModal}
        onConfirm={confirmBulkDelete}
      />
      {cellModal && (
        <CrudCellContentModal<TDto>
          open
          title={cellModal.col.cellDoubleClickTitle ?? cellModal.col.label}
          col={cellModal.col}
          item={cellModal.item}
          selectionLists={selectionLists}
          onClose={() => setCellModal(null)}
        />
      )}
      <CrudDeleteModal
        open={!!deleteTarget}
        title={deleteTarget?.title ?? ''}
        isModified={deleteTarget?.isModified}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={closeDeleteModal}
        onConfirm={confirmDelete}
      />
       {guardUnsavedChanges && (
      <CrudNavigationBlocker when={hasChanges} onSave={() => runSave()} />
      )}
    </>
  );

  
if (formMode !== 'closed' && formPresentation === 'page' && formCtx) {
  if (renderFormPage) {
    return (
      <div className="dir-rtl text-right p-6 min-h-screen bg-gray-50/50 dark:bg-gray-900">
        {renderFormPage(formCtx)}
      </div>
    );
  }
  return (
    <div className="dir-rtl text-right p-6 min-h-screen bg-gray-50/50 dark:bg-gray-900">
      <CrudFormPageShell<TDto>
        mode={formMode}
        columns={columns}
        selectionLists={selectionLists}
        initialValues={formInitialValues}
        fieldPermissions={fieldPermissions}
        isSaving={isFormSaving}
        error={formError}
        onSubmit={handleSubmit}
        onCancel={closeForm}
        formBody={customFormBody}
      />
    </div>
  );
}
    return (
    <CrudPageShell
    title={title}
      totalCount={items.length}
      newCount={newCount}
      modifiedCount={modifiedCount}
      hasChanges={hasChanges}
      saving={saving}
      onSave={() => runSave()}
      onReset={resetChanges}
      error={displayError ?? excelError}
      successMessage={successMessage ?? excelSuccessMessage}
      toolbar={tableToolbar}
      beforeTable={beforeTable}
      table={
        <CrudTableShell<TDto>
          columns={tableColumns}
          rows={enrichedRows.map((r) => r.node)}
          getRowKey={(item) => item.id}
          isLoading={isLoading}
          emptyMessage="رکوردی یافت نشد."
          showColumnFilters={enableColumnFilter}
          columnFilters={columnFilters}
          onColumnFilterChange={setColumnFilter}
          showDragColumn={enableDragDrop}
          showStatusColumn={enableStatusColumn}
          showActionsColumn={showActionsColumn}
          stickyAction={stickyAction}
          stickyActionWidth={stickyActionWidth}
          maxHeight={tableMaxHeight}
          onEndReached={paginationMode === 'infinite' ? loadMore : undefined}
          hasMore={paginationMode === 'infinite' ? hasMore : undefined}
          loadingMode={paginationMode === 'infinite' ? 'append' : 'replace'}
          sortState={sortState}
          onSortClick={enableSort ? toggleSort : undefined}
          sortEnabled={enableSort}
          renderRow={(item, stickyLayout) => {
          const row = enrichedRows.find((r) => r.node.id === item.id);

            if (!row) return <tr key={item.id} />;
            return (
              <TreeRow<TDto>
                row={row}
                columns={tableColumns}
                selectionLists={selectionLists}
                showStatusColumn={enableStatusColumn}
                showActionsColumn={showActionsColumn}
                enableEdit={enableEdit}
                enableDelete={enableDelete}
                enableDragDrop={enableDragDrop}
                enableInlineAddChild={enableInlineAddChild && canCreate}
                isEditingRow={editingRowId === item.id}
                cellEditMode={cellEditMode}
                permissionMode={permissionMode}
                resourcePermissions={resourcePermissions}
                stickyLayout={stickyLayout}
                actionWidth={stickyActionWidth ?? 100}
                onFieldChange={setField}
                onRowClick={handleRowClick}
                onEdit={handleEdit}
                onCommitRowEdit={commitRowEdit}
                onCancelRowEdit={cancelRowEdit}
                onDelete={handleDelete}
                onToggleExpand={toggleExpand}
                onAddChild={handleAddChild}
                onDiscardNew={discardNew}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
                enableView={enableView}
            rowDoubleClickAction={rowDoubleClickAction}
            onView={handleView}
            onCellDoubleClick={handleCellDoubleClick}
              onOpenDetailManager={handleOpenDetailManager}
              
  onOpenRelationManager={handleOpenRelationManager}
              />
            );
          }}
        />
      }
      footer={
        paginationMode !== 'none' && paginationMode !== 'infinite' && pagination ? (
          <CrudPagination
            pagination={pagination}
            onChange={setPagination}
            totalFiltered={rows.length}
          />
        ) : undefined
      }
      modals={modals}
    />
  );
}