import type { SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../columns/types';
import { getColumnSearchText } from '../columns/searchText';

/**
 * آیا این آیتم با جستجوی سراسری مطابقت دارد؟
 * جستجو در تمام ستون‌ها با `getColumnSearchText`.
 */
export function matchesGlobalSearch<T>(
  item: T,
  query: string,
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  return columns.some((col) => {
    const text = getColumnSearchText(item, col, selectionLists).toLowerCase();
    return text.includes(q);
  });
}

/**
 * آیا این آیتم با همه‌ی فیلترهای ستونی مطابقت دارد؟
 * فیلترهای خالی نادیده گرفته می‌شوند.
 */
export function matchesColumnFilters<T>(
  item: T,
  columnFilters: Record<string, string>,
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
): boolean {
  for (const [colKey, rawTerm] of Object.entries(columnFilters)) {
    const term = rawTerm?.trim().toLowerCase();
    if (!term) continue;

    const col = columns.find((c) => String(c.key) === colKey);
    if (!col) continue;

    const text = getColumnSearchText(item, col, selectionLists).toLowerCase();
    if (!text.includes(term)) return false;
  }
  return true;
}

/**
 * هر دو فیلتر (global + column) به‌صورت ترکیبی.
 */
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

/**
 * آیا هیچ فیلتری فعال است؟ (برای تشخیص حالت "searching")
 */
export function isAnyFilterActive(
  query: string,
  columnFilters: Record<string, string>,
): boolean {
  if (query.trim()) return true;
  return Object.values(columnFilters).some((v) => v?.trim() !== '');
}