/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · generic-crud-page, pagination-modes, infinite-scroll,
 *            server-side-filters, row-lock, permissions, form-modal,
 *            inline-add, table-shell, custom-form-renderers
 * LAYER    · templates
 * ────────────────────────────────────────────────────────────
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCrudRelationData } from '../hooks';
import { CrudTableShell,CrudDeleteModal ,CrudFormModal ,CrudFormPageShell,CrudPagination, FlatRow , CrudBulkDeleteModal , CrudNavigationBlocker , CrudPageShell , CrudTableToolbar , CrudSearchBar , CrudServerFilterBar, CrudExcelToolbar, CrudRelationManagerModal } from '../ui';
import { useRelationFormValues } from '../hooks';
import { canEditField } from '../domain';
import { useCrudDetailData } from '../hooks';
import { DetailCell } from '../ui/atoms/DetailCell';
import { CrudDetailManagerModal } from '../ui/organisms/CrudDetailManagerModal';
import {
  CrudProvider,
  createFlatStore,
  type FlatStoreConfig,
  type FlatStoreInstance,
} from '../store';
import type { BaseEntity } from '../api';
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
  useFilteredItems,
} from '../hooks';

import { useCrudSorting, useUnsavedChangesGuard } from '../hooks';
import { useCrudExcel } from '../hooks';
import { CrudCellContentModal } from '../ui';

export interface GenericCrudPageFeatures<TDto extends BaseEntity = BaseEntity> {
  enableAdd?: boolean;
  enableEdit?: boolean;
  enableDelete?: boolean;
  enableSearch?: boolean;
  enableColumnFilter?: boolean;
  enableStatusColumn?: boolean;
  addPresentation?: 'modal' | 'inline' | 'page';
  editPresentation?: 'modal' | 'inline' | 'page';  
  enableAddInline?: boolean;
  stickyAction?: 'left' | 'right';
  stickyActionWidth?: number;
  cellEditMode?: 'open' | 'locked';

  paginationMode?: 'client' | 'server' | 'infinite' | 'none';
  tableMaxHeight?: number | string;

  serverFilterDefs?: ServerFilterDef[];
  serverFilterMode?: 'auto' | 'manual';

  /** سطح ۱: بدنه‌ی فرم را override می‌کند — chrome استاندارد */
  renderForm?: FormRenderer<TDto>;
  /** سطح ۲: کل مودال را override می‌کند (backdrop + chrome + body) */
  renderFormModal?: FormRenderer<TDto>;
  /** سطح ۲: کل صفحه را override می‌کند */
  renderFormPage?: FormRenderer<TDto>;

    enableSort?: boolean;                  // ← NEW (پیش‌فرض: true)
  enableRefreshButton?: boolean;         // ← NEW (پیش‌فرض: true)
  enableBulkDelete?: boolean;            // ← NEW (پیش‌فرض: true)
  guardUnsavedChanges?: boolean;         // ← NEW (پیش‌فرض: true)

  enableExcelImport?: boolean;      // ← NEW
  enableExcelExport?: boolean;      // ← NEW
  enableExcelTemplate?: boolean;    // ← NEW
  excelExportScope?: 'filtered' | 'all';   // ← NEW (پیش‌فرض: 'filtered')
   // ─── View (NEW) ───
  enableView?: boolean;                   // پیش‌فرض: false
  viewPresentation?: 'modal' | 'page';    // پیش‌فرض: 'modal'
  renderView?: FormRenderer<TDto>;        // اختیاری

  // ─── Double-click (NEW) ───
    rowDoubleClickAction?: 'edit' | 'view' | 'auto' | 'none';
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
  pageFeatures?: GenericCrudPageFeatures<TDto>;

  /** 'page' (پیش‌فرض) = full page + padding; 'pane' = بدون padding/background برای embed */
  layout?: 'page' | 'pane';

  /** وقتی selection عوض می‌شود (برای master-detail) */
  onSelectionChange?: (selectedIds: Set<string>) => void;
}

export function GenericCrudPage<
  TDto extends BaseEntity,
  TCreateCmd,
  TUpdateCmd,
  TSearchReq = unknown,
>({
  title,
  columns,
  storeConfig,
  pageFeatures,
  layout = 'page',
  onSelectionChange,
}: GenericCrudPageProps<TDto, TCreateCmd, TUpdateCmd, TSearchReq>) {
  const storeRef = useRef<FlatStoreInstance<TDto, TCreateCmd, TUpdateCmd, TSearchReq> | null>(null);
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

    storeRef.current = createFlatStore<TDto, TCreateCmd, TUpdateCmd, TSearchReq>({
      ...storeConfig,
      columns,
      initialPagination,
    });
  }

  return (
    <CrudProvider store={storeRef.current}>
      <CrudPageBody
        title={title}
        columns={columns}
        pageFeatures={pageFeatures}
        layout={layout}
        onSelectionChange={onSelectionChange}
      />
    </CrudProvider>
  );
}

interface CrudPageBodyProps<TDto extends BaseEntity> {
  title: string;
  columns: ColumnDef<TDto>[];
  pageFeatures?: GenericCrudPageFeatures<TDto>;
  layout?: 'page' | 'pane';
  onSelectionChange?: (selectedIds: Set<string>) => void;
}

function CrudPageBody<TDto extends BaseEntity>({
  title,
  columns,
  pageFeatures,
  layout = 'page',
  onSelectionChange,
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

  const {
    items, isLoading, error: dataError, permissionMode, hasMore, loadMore, fetchData, refresh,
  } = useCrudData<TDto, any, any>();
  
const [cellModal, setCellModal] = useState<{ col: ColumnDef<TDto>; item: TDto } | null>(null);
const [relationModal, setRelationModal] = useState<{
  col: ColumnDef<TDto>;
  item: TDto;
} | null>(null);
  const {
    newItemIds, modifiedIds, setField, resetChanges,
    addRowInline, discardNewRow,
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
    useEffect(() => {
    onSelectionChange?.(selectedIds);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds]);  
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
  // ─── form initial values برای relation columns ───
  const relationFormData = useRelationFormValues(formMode, formTarget, columns);
  const {
  isImporting, isExporting, excelError, excelSuccessMessage,
  importFromExcel, exportToExcel, downloadExcelTemplate,
} = useCrudExcel<TDto, any, any>();
const excelToolbar = (enableExcelImport || enableExcelExport || enableExcelTemplate) ? (
  <CrudExcelToolbar
    enableImport={enableExcelImport}
    enableExport={enableExcelExport}
    enableTemplate={enableExcelTemplate}
    isImporting={isImporting}
    isExporting={isExporting}
    onImport={(file) => importFromExcel(file)}
    onExport={() =>
      exportToExcel(excelExportScope === 'all' ? items : filteredItems)
    }
    onDownloadTemplate={() => downloadExcelTemplate()}
  />
) : undefined;

  const { hasChanges, newCount, modifiedCount } = useCrudChanges<any, any>();
  const { pagination, setPagination } = useCrudPagination<any, any>();
  const { resourcePermissions } = useCrudPermissions<any, any>();
  const { filteredItems, pagedItems } = useFilteredItems<TDto>();


  const tableColumns = useMemo(() => columns.filter((c) => !c.hideInTable), [columns]);
  const canCreate = canCreateResource(permissionMode, resourcePermissions);
const { enrichedItems: afterRelation, refresh: refreshRelationData } = useCrudRelationData(
  pagedItems,
  tableColumns,
);
const { enrichedItems, refresh: refreshDetailData } = useCrudDetailData(
  afterRelation,
  tableColumns,
);
const [detailModal, setDetailModal] = useState<{
  col: ColumnDef<TDto>;
  item: TDto;
} | null>(null);
const handleOpenDetailManager = useCallback(
  (col: ColumnDef<TDto>, item: TDto) => {
    setDetailModal({ col, item });
  },
  [],
);
  // ─── effect: refetch on page/filter change (server mode) ───
  const pageIndexForEffect = paginationMode === 'server' ? (pagination?.pageIndex ?? 0) : 0;
  const pageSizeForEffect = paginationMode === 'server' ? (pagination?.pageSize ?? 0) : 0;
const { sortState, toggleSort } = useCrudSorting<any, any>();
const {
  bulkDeleteOpen, isBulkDeleting, bulkDeleteError,
  openBulkDeleteModal, closeBulkDeleteModal, confirmBulkDelete,
} = useCrudDelete<TDto, any, any>();

useUnsavedChangesGuard({
  hasChanges,
  enabled: guardUnsavedChanges,
});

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
    } else if (editPresentation === 'page') {
      openEditForm(item, { presentation: 'page' });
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
      onSubmit: submitForm,
      onCancel: closeForm,
    };
  }, [
    formMode, formTarget, formParentId, formInitialValues,
    fieldPermissions, columns, selectionLists, isFormSaving, formError, submitForm, closeForm,
  ]);

  const customFormBody = useMemo(() => {
    if (!formCtx) return undefined;
    if (formCtx.mode === 'view' && renderView) return renderView(formCtx);
    if (renderForm) return renderForm(formCtx);
    return undefined;
  }, [renderForm, renderView, formCtx]);

  const showActionsColumn = enableEdit || enableDelete;
  const displayError = dataError ?? saveError;
  const showModalAddButton = enableAdd && canCreate && addPresentation !== 'inline';
  const showInlineAddButton = enableAdd && canCreate && (addPresentation === 'inline' || enableAddInline);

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
    onAdd={showModalAddButton ? handleAddModal : undefined}
    onAddInline={showInlineAddButton ? handleAddInline : undefined}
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
          onExport={() =>
            exportToExcel(excelExportScope === 'all' ? items : filteredItems)
          }
          onDownloadTemplate={() => downloadExcelTemplate()}
        />
      ) : undefined
    }
  />
);
  const table = (
    <CrudTableShell<TDto>
      columns={tableColumns}      
      rows={enrichedItems} 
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
      maxHeight={tableMaxHeight}
      onEndReached={paginationMode === 'infinite' ? loadMore : undefined}
      hasMore={paginationMode === 'infinite' ? hasMore : undefined}
      loadingMode={paginationMode === 'infinite' ? 'append' : 'replace'}
       sortState={sortState}
  onSortClick={enableSort ? toggleSort : undefined}
  sortEnabled={enableSort}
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
          enableView={enableView}
            rowDoubleClickAction={rowDoubleClickAction}
            onView={handleView}
            onCellDoubleClick={handleCellDoubleClick}
            
  onOpenRelationManager={handleOpenRelationManager}
  
  onOpenDetailManager={handleOpenDetailManager}
        />
      )}
    />
  );

  const footer =
    paginationMode !== 'none' && paginationMode !== 'infinite' && pagination ? (
      <CrudPagination pagination={pagination} onChange={setPagination} totalFiltered={filteredItems.length} />
    ) : null;

    const modals = (
  <>
    {formMode !== 'closed' && formPresentation === 'modal' && formCtx && (
      renderFormModal ? renderFormModal(formCtx) : (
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

// ─── Page mode: کل view را جایگزین کن ───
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
        onSubmit={submitForm}
        onCancel={closeForm}
        formBody={customFormBody}
      />
    </div>
  );
}

    return (
    <CrudPageShell
    layout={layout}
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
      table={
        <CrudTableShell<TDto>
          columns={tableColumns}
          rows={enrichedItems}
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
          maxHeight={tableMaxHeight}
          onEndReached={paginationMode === 'infinite' ? loadMore : undefined}
          hasMore={paginationMode === 'infinite' ? hasMore : undefined}
          loadingMode={paginationMode === 'infinite' ? 'append' : 'replace'}
          sortState={sortState}
          onSortClick={enableSort ? toggleSort : undefined}
          sortEnabled={enableSort}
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
               enableView={enableView}
            rowDoubleClickAction={rowDoubleClickAction}
            onView={handleView}
            onCellDoubleClick={handleCellDoubleClick}
            
            onOpenRelationManager={handleOpenRelationManager}
            
    onOpenDetailManager={handleOpenDetailManager} 
            />
          )}
        />
      }
      footer={
        paginationMode !== 'none' && paginationMode !== 'infinite' && pagination ? (
          <CrudPagination
            pagination={pagination}
            onChange={setPagination}
            totalFiltered={filteredItems.length}
          />
        ) : undefined
      }
      modals={modals}
    />
  );
}