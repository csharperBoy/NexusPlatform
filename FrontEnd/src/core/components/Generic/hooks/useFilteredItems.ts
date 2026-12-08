import { useMemo } from 'react';
import type { BaseEntity } from '../api/entities';
import { matchesAllFilters } from '../domain/filters/matches';
import { sortItems } from '../domain/sorting';
import {
  useCrudData, useCrudFilters, useCrudPagination,
  useCrudSelectionLists, useCrudEditing, useCrudSorting,
} from './index';

export function useFilteredItems<T extends BaseEntity>() {
  const { items, columns } = useCrudData<T, any, any>();
  const { globalSearch, columnFilters } = useCrudFilters<any, any>();
  const { selectionLists } = useCrudSelectionLists<any, any>();
  const { pagination } = useCrudPagination<any, any>();
  const { newItemIds } = useCrudEditing<T, any, any>();
  const { sortState } = useCrudSorting<any, any>();

  return useMemo(() => {
    const filteredItems = items.filter(
      (it) =>
        newItemIds.has(it.id) ||
        matchesAllFilters(it, globalSearch, columnFilters, columns, selectionLists),
    );

    // ─── client-side sort (فقط اگر server mode نباشد) ───
    const isServerMode = pagination?.mode === 'server';
    const sortedItems = isServerMode
      ? filteredItems
      : sortItems(filteredItems, sortState, columns);

    const pagedItems =
      pagination && pagination.mode === 'client'
        ? sortedItems.slice(
            pagination.pageIndex * pagination.pageSize,
            (pagination.pageIndex + 1) * pagination.pageSize,
          )
        : sortedItems;

    return { filteredItems: sortedItems, pagedItems };
  }, [items, globalSearch, columnFilters, columns, selectionLists, pagination, newItemIds, sortState]);
}