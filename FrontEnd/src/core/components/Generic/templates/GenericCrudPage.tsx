/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · generic-crud-page, pagination-modes, infinite-scroll,
 *            server-side-filters, row-lock, permissions, form-modal,
 *            inline-add, table-shell
 * LAYER    · templates
 * ────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { CrudProvider, createFlatStore, type FlatStoreConfig, type FlatStoreInstance } from '../store';
import type { BaseEntity } from '../api';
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
  useCrudPagination,
  useCrudPermissions,
  useFilteredItems,
} from '../hooks';
import { CrudServerFilterBar } from '../ui/molecules/CrudServerFilterBar';
import { CrudHeaderBar } from '../ui/molecules/CrudHeaderBar';
import { CrudSearchBar } from '../ui/molecules/CrudSearchBar';
import { CrudBanners } from '../ui/molecules/CrudBanners';
import { CrudTableShell } from '../ui/organisms/CrudTableShell';
import { CrudDeleteModal } from '../ui/organisms/CrudDeleteModal';
import { CrudFormModal } from '../ui/organisms/CrudFormModal';
import { CrudPagination } from '../ui/organisms/CrudPagination';
import { FlatRow } from '../ui/rows/FlatRow';
import { ServerFilterDef } from '../types/serverFilters';
export interface GenericCrudPageFeatures {
  enableAdd?: boolean;
  enableEdit?: boolean;
  enableDelete?: boolean;
  enableSearch?: boolean;
  enableColumnFilter?: boolean;
  enableStatusColumn?: boolean;
  addPresentation?: 'modal' | 'inline' | 'page';
  editPresentation?: 'modal' | 'inline';
  enableAddInline?: boolean;
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
  cellEditMode?: 'open' | 'locked';

  paginationMode?: 'client' | 'server' | 'infinite' | 'none';
  tableMaxHeight?: number | string;

  serverFilterDefs?: ServerFilterDef[];
  serverFilterMode?: 'auto' | 'manual';
}

interface GenericCrudPageProps<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
> {
  title: string;
  columns: ColumnDef<TDto>[];
  storeConfig: Omit<FlatStoreConfig<TDto, TCreateCmd, TUpdateCmd, TSearchReq>, 'columns'>;
  pageFeatures?: GenericCrudPageFeatures;
}

export function GenericCrudPage<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>({ title, columns, storeConfig, pageFeatures }: GenericCrudPageProps<TDto, TCreateCmd, TUpdateCmd, TSearchReq>) {
  const storeRef = useRef<FlatStoreInstance<TDto, TCreateCmd, TUpdateCmd, TSearchReq> | null>(null);
  if (!storeRef.current) {
    // اگر paginationMode ندادی، از initialPagination استنتاج کن، وگرنه 'none'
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
      // server | infinite
      initialPagination = initialPagination
        ? { ...initialPagination, mode: 'server' }
        : { pageIndex: 0, pageSize: 20, totalCount: 0, mode: 'server' };
    }

    storeRef.current = createFlatStore<TDto, TCreateCmd, TUpdateCmd, TSearchReq>({
      ...storeConfig,
      columns,
      initialPagination,
    });
  }

  return (
    <CrudProvider store={storeRef.current}>
      <CrudPageBody title={title} columns={columns} pageFeatures={pageFeatures} />
    </CrudProvider>
  );
}

interface CrudPageBodyProps<TDto extends BaseEntity> {
  title: string;
  columns: ColumnDef<TDto>[];
  pageFeatures?: GenericCrudPageFeatures;
}

function CrudPageBody<TDto extends BaseEntity>({
  title,
  columns,
  pageFeatures,
}: CrudPageBodyProps<TDto>) {
const {
  enableAdd = true,
  enableEdit = true,
  enableDelete = true,
  enableSearch = true,
  enableColumnFilter = true,
  enableStatusColumn = true,
  addPresentation = 'modal',
  editPresentation = 'inline',
  enableAddInline = false,
  stickyAction,
  stickyActionWidth,
  cellEditMode = 'locked',
  paginationMode = 'none',
  tableMaxHeight,
  serverFilterDefs = [],
  serverFilterMode = 'auto',
} = pageFeatures ?? {};

const {
  items, isLoading, error: dataError, permissionMode, hasMore, loadMore, fetchData,
} = useCrudData<TDto, any, any>();
  const {
    newItemIds, modifiedIds, setField, resetChanges,
    addRowInline, discardNewRow,
    editingRowId, openRowEdit, commitRowEdit, cancelRowEdit,
  } = useCrudEditing<TDto, any, any>();
  const { selectedIds, lastSelectedId, toggleSelection, selectOnly, selectRange } = useCrudSelection<any, any>();
const {
  globalSearch, columnFilters, serverFilterValues,
  setGlobalSearch, setColumnFilter, setServerFilter, setServerFilters, clearFilters,
} = useCrudFilters<any, any>();
  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { saving, saveError, successMessage, runSave } = useCrudSave<any, any>();
  const { deleteTarget, isDeleting, deleteError, openDeleteModal, closeDeleteModal, confirmDelete } = useCrudDelete<TDto, any, any>();
  const { formMode, formTarget, formParentId, formPresentation, isFormSaving, formError, openAddForm, openEditForm, closeForm, submitForm } = useCrudForm<TDto, any, any>();
  const { hasChanges, newCount, modifiedCount } = useCrudChanges<any, any>();
  const { pagination, setPagination } = useCrudPagination<any, any>();
  const { resourcePermissions } = useCrudPermissions<any, any>();
  const canCreate = canCreateResource(permissionMode, resourcePermissions);
  const { filteredItems, pagedItems } = useFilteredItems<TDto>();

  const tableColumns = useMemo(() => columns.filter((c) => !c.hideInTable), [columns]);

  const handleRowClick = useCallback(
    (e: React.MouseEvent, id: string) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.ctrlKey || e.metaKey) toggleSelection(id);
      else if (e.shiftKey && lastSelectedId) {
        const orderedIds = pagedItems.map((it) => it.id);
        selectRange(lastSelectedId, id, orderedIds);
      } else selectOnly(id);
    },
    [toggleSelection, lastSelectedId, pagedItems, selectRange, selectOnly],
  );

  const handleAddModal = useCallback(() => {
    openAddForm({ presentation: addPresentation === 'page' ? 'page' : 'modal' });
  }, [openAddForm, addPresentation]);

  const handleAddInline = useCallback(() => {
    const id = addRowInline();
    if (id === null) alert('دسترسی افزودن ندارید.');
  }, [addRowInline]);
  
  const handleEdit = useCallback(
    (item: TDto) => {
      if (editPresentation === 'inline') {
        openRowEdit(item.id);
      } else {
        openEditForm(item, { presentation: 'modal' });
      }
    },
    [editPresentation, openRowEdit, openEditForm],
  );

  const handleDelete = useCallback(
    (item: TDto) => {
      const displayTitle = String((item as any).title ?? (item as any).name ?? item.id);
      openDeleteModal(item, displayTitle);
    },
    [openDeleteModal],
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
    const showModalAddButton = enableAdd && canCreate && addPresentation !== 'inline';
  const showInlineAddButton = enableAdd && canCreate && (addPresentation === 'inline' || enableAddInline);
  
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
          onAdd={showModalAddButton ? handleAddModal : undefined}
          onAddInline={showInlineAddButton ? handleAddInline : undefined}
        />
        <CrudBanners error={displayError} success={successMessage} />
        {enableSearch && (
          <CrudSearchBar value={globalSearch} onChange={setGlobalSearch} />
        )}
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
      </div>

      <CrudTableShell<TDto>
        columns={tableColumns}
        rows={pagedItems}
        getRowKey={(item) => item.id}
        isLoading={isLoading}
        emptyMessage="رکوردی یافت نشد."
        showColumnFilters={enableColumnFilter}
        columnFilters={columnFilters}
        onColumnFilterChange={setColumnFilter}
        showStatusColumn={enableStatusColumn}
        showActionsColumn={showActionsColumn}
        stickyAction={stickyAction}
        stickyActionWidth={stickyActionWidth}
          maxHeight={tableMaxHeight}   // ← جدیده (پیش‌فرض از داخل = calc(100vh - 220px))
  onEndReached={paginationMode === 'infinite' ? loadMore : undefined}
  hasMore={paginationMode === 'infinite' ? hasMore : undefined}
  loadingMode={paginationMode === 'infinite' ? 'append' : 'replace'}

        renderRow={(item, stickyLayout) => (
          <FlatRow<TDto>
            item={item}
            columns={tableColumns}
            selectionLists={selectionLists}
            isSelected={selectedIds.has(item.id)}
            isModified={modifiedIds.has(item.id)}
            isNew={newItemIds.has(item.id)}
            isEditingRow={editingRowId === item.id}
            cellEditMode={cellEditMode}
            permissionMode={permissionMode}
            resourcePermissions={resourcePermissions}
            showStatusColumn={enableStatusColumn}
            showActionsColumn={showActionsColumn}
            enableEdit={enableEdit}
            enableDelete={enableDelete}
            stickyLayout={stickyLayout}
            actionWidth={stickyActionWidth ?? 100}
            onFieldChange={setField}
            onRowClick={handleRowClick}
            onEdit={handleEdit}
            onCommitRowEdit={commitRowEdit}
            onCancelRowEdit={cancelRowEdit}
            onDelete={handleDelete}
            onDiscardNew={discardNewRow}
          />
        )}
      />
      
   

      {paginationMode !== 'none' && paginationMode !== 'infinite' && pagination && (
        <CrudPagination
          pagination={pagination}
          onChange={setPagination}
          totalFiltered={filteredItems.length}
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
          onSubmit={submitForm}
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