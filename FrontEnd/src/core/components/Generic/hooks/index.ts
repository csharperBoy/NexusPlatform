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
  SaveSlice,
  SelectionListsSlice,
  SelectionSlice,
  TreeSlice,
} from '../slices/types';
import type { TreeStoreState } from '../slices/storeType';

export { useCrudForm } from './useCrudForm';

export function useCrudData<TDto extends BaseEntity, C, U, S = unknown>() {
  return useCrudStore<DataSlice<TDto> & { columns: ColumnDef<TDto>[] }, DataSlice<TDto> & { columns: ColumnDef<TDto>[] }>(
    useShallow((s) => ({
      columns: s.columns,
      items: s.items,
      initialItems: s.initialItems,
      isLoading: s.isLoading,
      error: s.error,
      fetchData: s.fetchData,
      setItems: s.setItems,
      setInitialItems: s.setInitialItems,
      resetToInitial: s.resetToInitial,
      clearError: s.clearError,
    })),
  );
}

export function useCrudEditing<TDto extends BaseEntity, C, U, S = unknown>() {
  return useCrudStore<EditingSlice<TDto>, EditingSlice<TDto>>(
    useShallow((s) => ({
      newItemIds: s.newItemIds,
      modifiedIds: s.modifiedIds,
      deletedIds: s.deletedIds,
      setField: s.setField,
      resetChanges: s.resetChanges,
    })),
  );
}

export function useCrudFilters<C, U, S = unknown>() {
  return useCrudStore<FiltersSlice, FiltersSlice>(
    useShallow((s) => ({
      globalSearch: s.globalSearch,
      columnFilters: s.columnFilters,
      setGlobalSearch: s.setGlobalSearch,
      setColumnFilter: s.setColumnFilter,
      clearFilters: s.clearFilters,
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

/** hook کمکی: hasChanges و counts */
export function useCrudChanges<C, U, S = unknown>() {
  return useCrudStore<
    { newItemIds: Set<string>; modifiedIds: Set<string>; deletedIds: Set<string> },
    { hasChanges: boolean; newCount: number; modifiedCount: number; deletedCount: number; totalChanges: number }
  >(
    useShallow((s: any) => ({
      hasChanges:
        s.modifiedIds.size > 0 || s.newItemIds.size > 0 || s.deletedIds.size > 0,
      newCount: s.newItemIds.size,
      modifiedCount: s.modifiedIds.size,
      deletedCount: s.deletedIds.size,
      totalChanges: s.modifiedIds.size + s.newItemIds.size + s.deletedIds.size,
    })),
  );
}