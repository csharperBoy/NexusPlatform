import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { CrudProvider, createTreeStore, type TreeStoreConfig, type TreeStoreInstance } from '../store';
import type { HierarchicalEntity } from '../api';
import { type ColumnDef, buildFieldPermissions, canCreateResource } from '../domain';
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
  useCrudTree,
  useCrudPermissions,
  useTreeRows,
  useCrudPagination,
} from '../hooks';
import { CrudHeaderBar } from '../ui/molecules/CrudHeaderBar';
import { CrudSearchBar } from '../ui/molecules/CrudSearchBar';
import { CrudBanners } from '../ui/molecules/CrudBanners';
import { RootDropZone } from '../ui/molecules/RootDropZone';
import { CrudTableShell } from '../ui/organisms/CrudTableShell';
import { CrudDeleteModal } from '../ui/organisms/CrudDeleteModal';
import { CrudFormModal } from '../ui/organisms/CrudFormModal';
import { TreeRow } from '../ui/rows/TreeRow';
import type { ServerFilterDef } from '../types/serverFilters';
import { CrudServerFilterBar } from '../ui/molecules/CrudServerFilterBar';
import { CrudPagination } from '../ui';

export interface GenericTreeCrudPageFeatures {
  enableAddAsRoot?: boolean;
  enableInlineAddChild?: boolean;
  enableEdit?: boolean;
  enableDelete?: boolean;
  enableDragDrop?: boolean;
  enableSearch?: boolean;
  enableColumnFilter?: boolean;
  enableStatusColumn?: boolean;
  enableExpandCollapseAll?: boolean;
  addMode?: 'modal' | 'inline';
  editMode?: 'modal' | 'inline';
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
  cellEditMode?: 'open' | 'locked';

  paginationMode?: 'client' | 'server' | 'infinite' | 'none';
  tableMaxHeight?: number | string;

  serverFilterDefs?: ServerFilterDef[];
  serverFilterMode?: 'auto' | 'manual';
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
  pageFeatures?: GenericTreeCrudPageFeatures;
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
    if (paginationMode === 'none') {
      initialPagination = null;
    } else if (paginationMode === 'client') {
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
  pageFeatures?: GenericTreeCrudPageFeatures;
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
} = pageFeatures ?? {};

  const { items, isLoading, error: dataError, permissionMode, hasMore, loadMore,fetchData } =
    useCrudData<TDto, any, any>();
  const {
    newItemIds, modifiedIds, setField, resetChanges,
    editingRowId, openRowEdit, commitRowEdit, cancelRowEdit,
  } = useCrudEditing<TDto, any, any>();
  const { selectedIds, lastSelectedId, toggleSelection, selectOnly, selectRange } = useCrudSelection<any, any>();
  
const {
  globalSearch, columnFilters, serverFilterValues,
  setGlobalSearch, setColumnFilter, setServerFilter, setServerFilters, clearFilters,
} = useCrudFilters<any, any>();
const { pagination, setPagination } = useCrudPagination<any, any>();

  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { saving, saveError, successMessage, runSave } = useCrudSave<any, any>();
  const { deleteTarget, isDeleting, deleteError, openDeleteModal, closeDeleteModal, confirmDelete } = useCrudDelete<TDto, any, any>();
  const { formMode, formTarget, formParentId, formPresentation, isFormSaving, formError, openAddForm, openEditForm, closeForm, submitForm } = useCrudForm<TDto, any, any>();
  const { hasChanges, newCount, modifiedCount } = useCrudChanges<any, any>();
  const { resourcePermissions } = useCrudPermissions<any, any>();
const canCreate = canCreateResource(permissionMode, resourcePermissions);
  const {
    draggedIds, dragOverId, isOverRootZone, maxDepth,
    toggleExpand, expandAll, collapseAll,
    setDraggedIds, setDragOverId, setIsOverRootZone,
    canMoveNodes, moveNodes, addChild, discardNew, setExpanded,
  } = useCrudTree<TDto, any, any>();

  const rows = useTreeRows<TDto>(sortChildren);
  const displayedRows = useMemo(() => {
  if (paginationMode === 'client' && pagination) {
    const start = pagination.pageIndex * pagination.pageSize;
    const end = start + pagination.pageSize;
    return rows.slice(start, end);
  }
  return rows;
}, [rows, pagination, paginationMode]);
  const tableColumns = useMemo(() => columns.filter((c) => !c.hideInTable), [columns]);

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
      } else {
        openAddForm({ parentId, presentation: 'modal' });
      }
    },
    [canCreate, addMode, addChild, openAddForm, maxDepth, newItemIds],
  );

  const handleEdit = useCallback(
    (item: TDto) => {
      if (editMode === 'inline') openRowEdit(item.id);
      else openEditForm(item, { presentation: 'modal' });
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

  const formInitialValues = useMemo<Record<string, unknown> | undefined>(() => {
    if (formMode === 'edit' && formTarget) return formTarget as unknown as Record<string, unknown>;
    if (formMode === 'add' && formParentId != null) return { parentId: formParentId };
    return undefined;
  }, [formMode, formTarget, formParentId]);

  const fieldPermissions = useMemo(
    () =>
      formMode === 'edit' && formTarget
        ? buildFieldPermissions(formTarget, columns, permissionMode, resourcePermissions)
        : undefined,
    [formMode, formTarget, columns, permissionMode, resourcePermissions],
  );

  const showActionsColumn = enableEdit || enableDelete;
  const displayError = dataError ?? saveError;

  
const pageIndexForEffect = paginationMode === 'server' ? (pagination?.pageIndex ?? 0) : 0;
const pageSizeForEffect = paginationMode === 'server' ? (pagination?.pageSize ?? 0) : 0;

const isFirstFetchRef = useRef(true);
useEffect(() => {
  if (isFirstFetchRef.current) {
    isFirstFetchRef.current = false;
    return;
  }
  fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [pageIndexForEffect, pageSizeForEffect]);

  return (
    <div className="p-6 dir-rtl text-right bg-gray-50/50 min-h-screen dark:bg-gray-900 space-y-4">
      <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700 space-y-4">
        <CrudHeaderBar
          title={title}
          totalCount={items.length}
          selectedCount={selectedIds.size}
          newCount={newCount}
          modifiedCount={modifiedCount}
          hasChanges={hasChanges}
          saving={saving}
          onSave={() => runSave()}
          onReset={resetChanges}
          onAdd={enableAddAsRoot && canCreate ? () => handleAddChild(null) : undefined}
          addLabel="افزودن ریشه"
        />
        <CrudBanners error={displayError} success={successMessage} />
        {(enableSearch || enableExpandCollapseAll) && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-gray-700">            
            {enableSearch && (
              <CrudSearchBar value={globalSearch} onChange={setGlobalSearch} />
            )}
            {enableExpandCollapseAll && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <button type="button" onClick={expandAll} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded border border-gray-300">
                  گسترش همه
                </button>
                <button type="button" onClick={collapseAll} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded border border-gray-300">
                  جمع‌کردن همه
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      {serverFilterDefs.length > 0 && (
        <CrudServerFilterBar
          filters={serverFilterDefs}
          values={serverFilterValues}
          mode={serverFilterMode}
          onChange={(key, value) => setServerFilter(key, value)}
          onApply={(values) => setServerFilters(values)}
          onClear={() => clearFilters()}
          selectionLists={selectionLists}
          isLoading={isLoading}
        />
      )}
      {enableDragDrop && (
        <RootDropZone
          visible={draggedIds.length > 0}
          active={isOverRootZone}
          onDragOver={handleRootDragOver}
          onDragLeave={handleRootDragLeave}
          onDrop={handleRootDrop}
        />
      )}

     
      <CrudTableShell<TDto>
        columns={tableColumns}
        rows={displayedRows.map((r) => r.node)}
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
        renderRow={(item, stickyLayout) => {
          const row = displayedRows.find((r) => r.node.id === item.id);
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
            />
          );
        }}
      />
      {paginationMode !== 'none' && paginationMode !== 'infinite' && pagination && (
        <CrudPagination
          pagination={pagination}
          onChange={setPagination}
          totalFiltered={rows.length}
        />
      )}
      
      {formMode !== 'closed' && formPresentation === 'modal' && (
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
    </div>
  );
}