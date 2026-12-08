import { useMemo } from 'react';
import type { HierarchicalEntity } from '../api/entities';
import { matchesAllFilters, isAnyFilterActive } from '../domain/filters/matches';
import { flattenTree, type FlattenedNode } from '../domain/tree/flatten';
import {
  useCrudData,
  useCrudEditing,
  useCrudFilters,
  useCrudSelection,
  useCrudSelectionLists,
} from './index';
import { useCrudTree } from './index';
import { useCrudSorting } from './index';
import { buildSortComparator } from '../domain/sorting';

export function useTreeRows<T extends HierarchicalEntity>(
  sortChildren?: (a: T, b: T) => number,
): FlattenedNode<T>[] {
  const { items, columns } = useCrudData<T, any, any>();
  const { globalSearch, columnFilters } = useCrudFilters<any, any>();
  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { modifiedIds, newItemIds } = useCrudEditing<T, any, any>();
  const { selectedIds } = useCrudSelection<any, any>();
  
const { sortState } = useCrudSorting<any, any>();
  const {
    expandedIds,
    draggedIds,
    dragOverId,
    depthInfo,
    maxDepth,
  } = useCrudTree<T, any, any>();

  return useMemo(() => {
    const isFiltering = isAnyFilterActive(globalSearch, columnFilters);
        const matchesFilter = isFiltering
      ? (item: T) =>
          newItemIds.has(item.id) ||
          matchesAllFilters(
            item,
            globalSearch,
            columnFilters,
            columns,
            selectionLists,
          )
      : undefined;
  // اگر column sort فعال است، از آن استفاده کن، وگرنه sortChildren داده‌شده
  const effectiveSort =
    sortState.key != null
      ? buildSortComparator(sortState, columns) ?? sortChildren
      : sortChildren;

    return flattenTree(items, {
      expandedIds,
      matchesFilter,      
      sortChildren: effectiveSort,
      isModified: (id) => modifiedIds.has(id),
      isSelected: (id) => selectedIds.has(id),
      isDragging: (id) => draggedIds.includes(id),
      isNew: (id) => newItemIds.has(id),
      dragOverId,
      canAddChild:
        maxDepth == null
          ? undefined
          : (id) => {
              const d = depthInfo?.depth.get(id);
              return d == null || d + 1 < maxDepth;
            },
    });
  }, [
    items,
    columns,
    globalSearch,
    columnFilters,
    selectionLists,
    modifiedIds,
    newItemIds,
    selectedIds,
    expandedIds,
    draggedIds,
    dragOverId,
    depthInfo,
    maxDepth,
    sortChildren,
  ]);
}