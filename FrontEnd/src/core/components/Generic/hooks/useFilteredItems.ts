import { useMemo } from 'react';
import type { BaseEntity } from '../api/entities';
import { matchesAllFilters } from '../domain/filters/matches';
import {
  useCrudData,
  useCrudFilters,
  useCrudPagination,
  useCrudSelectionLists,
  useCrudEditing,
} from './index';

export function useFilteredItems<T extends BaseEntity>() {
  const { items, columns } = useCrudData<T, any, any>();
  const { globalSearch, columnFilters } = useCrudFilters<any, any>();
  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { pagination } = useCrudPagination<any, any>();
  const { newItemIds } = useCrudEditing<T, any, any>();

  return useMemo(() => {
    const filteredItems = items.filter(
      (it) =>
        newItemIds.has(it.id) ||
        matchesAllFilters(it, globalSearch, columnFilters, columns, selectionLists),
    );

    const pagedItems =
      pagination && pagination.mode === 'client'
        ? filteredItems.slice(
            pagination.pageIndex * pagination.pageSize,
            (pagination.pageIndex + 1) * pagination.pageSize,
          )
        : filteredItems;

    return { filteredItems, pagedItems };
  }, [items, globalSearch, columnFilters, columns, selectionLists, pagination, newItemIds]);
}