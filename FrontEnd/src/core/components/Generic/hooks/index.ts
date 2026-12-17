//src/core/components/Generic/hooks/index.ts
import { useShallow } from 'zustand/react/shallow';
import type {
  BaseEntity,
  HierarchicalEntity,
} from '../api/entities';
import type { ColumnDef } from '../domain/columns/types';
import { useCrudStore } from '../store/useCrudStore';
import type {  
  DataSlice,
  DeleteSlice,
  EditingSlice,
  FiltersSlice,
  FormSlice,
  PaginationSlice,
  PaginationState,
  PermissionMode,
  SaveSlice,
  SelectionListsSlice,
  SelectionSlice,
  TreeSlice,TreeStoreState
} from '../slices';
export { useCrudPermissions } from './useCrudPermissions';
export { useCrudForm } from './useCrudForm';
export { useFilteredItems } from './useFilteredItems';
export { useCrudChanges } from './useCrudChanges';
export { useTreeRows } from './useTreeRows';
export { useCrudSorting } from './useCrudSorting';
export { useUnsavedChangesGuard } from './useUnsavedChangesGuard';
export { useCrudExcel } from './useCrudExcel';
export { useCrudRelationData } from './useCrudRelationData';
export { useRelationFormValues } from './useRelationFormValues';
export { useCrudDetailData } from './useCrudDetailData';
export function useCrudData<TDto extends BaseEntity, C = unknown, U = unknown, S = unknown>() {
  return useCrudStore<
    any,
    DataSlice<TDto> & {
      columns: ColumnDef<TDto>[];
      permissionMode: PermissionMode;
      hasMore: boolean;
      pagination: PaginationState | null;
    }
  >(
    useShallow((s: any) => {
      const pagination = s.pagination as PaginationState | null;
      return {
        columns: s.columns,
        items: s.items,
        initialItems: s.initialItems,
        totalCount: s.totalCount,
        isLoading: s.isLoading,
        error: s.error,
        permissionMode: s.permissionMode,
        pagination,
        hasMore:
          pagination && pagination.mode === 'server'
            ? s.items.length < pagination.totalCount
            : false,
        fetchData: s.fetchData,
        loadMore: s.loadMore,
        setItems: s.setItems,
        setInitialItems: s.setInitialItems,
        resetToInitial: s.resetToInitial,
        clearError: s.clearError,
        refresh: s.refresh,
      };
    }),
  );
}

export function useCrudEditing<TDto extends BaseEntity, C, U, S = unknown>() {
  return useCrudStore<EditingSlice<TDto>, EditingSlice<TDto>>(
    useShallow((s) => ({
      newItemIds: s.newItemIds,
      modifiedIds: s.modifiedIds,
      deletedIds: s.deletedIds,
      editingRowId: s.editingRowId,
      setField: s.setField,
      resetChanges: s.resetChanges,
      addRowInline: s.addRowInline,
      discardNewRow: s.discardNewRow,
      openRowEdit: s.openRowEdit,
      commitRowEdit: s.commitRowEdit,
      cancelRowEdit: s.cancelRowEdit,
    })),
  );
}

export function useCrudFilters<C, U, S = unknown>() {
  return useCrudStore<FiltersSlice, FiltersSlice>(
    useShallow((s) => ({
      globalSearch: s.globalSearch,
      columnFilters: s.columnFilters,
      serverFilterValues: s.serverFilterValues,
      setGlobalSearch: s.setGlobalSearch,
      setColumnFilter: s.setColumnFilter,
      setServerFilter: s.setServerFilter,
      clearFilters: s.clearFilters,
      setServerFilters: s.setServerFilters,      
    })),
  );
}

export function useCrudSelection<C, U, S = unknown>() {
  return useCrudStore<SelectionSlice, SelectionSlice>(
    useShallow((s) => ({
      selectedIds: s.selectedIds,
      lastSelectedId: s.lastSelectedId,
      setSelectedIds: s.setSelectedIds,
      clearSelection: s.clearSelection,
      toggleSelection: s.toggleSelection,
      selectOnly: s.selectOnly,
      selectRange: s.selectRange,
    })),
  );
}

export function useCrudDelete<TDto extends BaseEntity, C, U, S = unknown>() {
  return useCrudStore<DeleteSlice<TDto>, DeleteSlice<TDto>>(
    useShallow((s) => ({
      deleteTarget: s.deleteTarget,
      isDeleting: s.isDeleting,
      deleteError: s.deleteError,
      openDeleteModal: s.openDeleteModal,
      closeDeleteModal: s.closeDeleteModal,
      confirmDelete: s.confirmDelete,
      bulkDeleteError: s.bulkDeleteError,
      bulkDeleteOpen: s.bulkDeleteOpen,
      closeBulkDeleteModal: s.closeBulkDeleteModal,
      openBulkDeleteModal: s.openBulkDeleteModal,
      isBulkDeleting: s.isBulkDeleting,
      confirmBulkDelete: s.confirmBulkDelete,      
    })),
  );
}

export function useCrudSave<C, U, S = unknown>() {
  return useCrudStore<SaveSlice, SaveSlice>(
    useShallow((s) => ({
      saving: s.saving,
      saveError: s.saveError,
      successMessage: s.successMessage,
      runSave: s.runSave,
      clearSuccessMessage: s.clearSuccessMessage,
    })),
  );
}

export function useCrudPagination<C, U, S = unknown>() {
  return useCrudStore<PaginationSlice, PaginationSlice>(
    useShallow((s) => ({
      pagination: s.pagination,
      setPagination: s.setPagination,
    })),
  );
}

export function useCrudSelectionLists<C, U, S = unknown>() {
  return useCrudStore<SelectionListsSlice, SelectionListsSlice>(
    useShallow((s) => ({
      selectionLists: s.selectionLists,
      setSelectionList: s.setSelectionList,
      setSelectionLists: s.setSelectionLists,
    })),
  );
}


export function useCrudTree<
  TDto extends HierarchicalEntity,
  C,
  U,
  S = unknown,
>() {
  return useCrudStore<TreeSlice<TDto> & TreeStoreState<TDto, C, U, S>, TreeSlice<TDto> & { items: TDto[] }>(
    useShallow((s) => ({
      items: s.items,
      expandedIds: s.expandedIds,
      draggedIds: s.draggedIds,
      dragOverId: s.dragOverId,
      isOverRootZone: s.isOverRootZone,
      depthInfo: s.depthInfo,
      maxDepth: s.maxDepth,
      toggleExpand: s.toggleExpand,
      setExpanded: s.setExpanded,
      expandAll: s.expandAll,
      collapseAll: s.collapseAll,
      setDraggedIds: s.setDraggedIds,
      setDragOverId: s.setDragOverId,
      setIsOverRootZone: s.setIsOverRootZone,
      canMoveNodes: s.canMoveNodes,
      moveNodes: s.moveNodes,
      addChild: s.addChild,
      discardNew: s.discardNew,
    })),
  );
}