/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · client-filters, persian-text-normalization
 * LAYER    · domain/filters
 * ────────────────────────────────────────────────────────────
 */
import type { SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../columns/types';
import { getColumnSearchText } from '../columns/searchText';
import { normalizePersianText } from '../utils/normalizeText';

export function matchesGlobalSearch<T>(
  item: T,
  query: string,
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
): boolean {
  const q = normalizePersianText(query);
  if (!q) return true;

  return columns.some((col) => {
    const text = normalizePersianText(
      getColumnSearchText(item, col, selectionLists),
    );
    return text.includes(q);
  });
}

export function matchesColumnFilters<T>(
  item: T,
  columnFilters: Record<string, string>,
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
): boolean {
  for (const [colKey, rawTerm] of Object.entries(columnFilters)) {
    const term = normalizePersianText(rawTerm);
    if (!term) continue;

    const col = columns.find((c) => String(c.key) === colKey);
    if (!col) continue;

    const text = normalizePersianText(
      getColumnSearchText(item, col, selectionLists),
    );
    if (!text.includes(term)) return false;
  }
  return true;
}

export function matchesAllFilters<T>(
  item: T,
  query: string,
  columnFilters: Record<string, string>,
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
): boolean {
  return (
    matchesGlobalSearch(item, query, columns, selectionLists) &&
    matchesColumnFilters(item, columnFilters, columns, selectionLists)
  );
}

export function isAnyFilterActive(
  query: string,
  columnFilters: Record<string, string>,
): boolean {
  if (query.trim()) return true;
  return Object.values(columnFilters).some((v) => v?.trim() !== '');
}