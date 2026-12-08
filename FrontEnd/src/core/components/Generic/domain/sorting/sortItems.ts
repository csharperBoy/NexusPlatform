/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · sorting
 * LAYER    · domain/sorting
 * ────────────────────────────────────────────────────────────
 */
import type { ColumnDef } from '../columns/types';
import type { SortState } from '../../slices/types';

function getSortValue<T>(item: T, col: ColumnDef<T>): unknown {
  const key = col.sortKey ?? String(col.key);
  return (item as Record<string, unknown>)[key];
}

function compareValues(a: unknown, b: unknown, col: ColumnDef<any>): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;

  if (col.type === 'number' || col.valueType === 'number') {
    return Number(a) - Number(b);
  }
  if (col.type === 'date') {
    const ta = a instanceof Date ? a.getTime() : new Date(String(a)).getTime();
    const tb = b instanceof Date ? b.getTime() : new Date(String(b)).getTime();
    return ta - tb;
  }
  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return Number(!!a) - Number(!!b);
  }
  // string — Persian collation
  return String(a).localeCompare(String(b), 'fa');
}

export function buildSortComparator<T>(
  sortState: SortState,
  columns: ColumnDef<T>[],
): ((a: T, b: T) => number) | null {
  if (!sortState.key) return null;
  const col = columns.find((c) => String(c.key) === sortState.key);
  if (!col) return null;

  const sign = sortState.direction === 'desc' ? -1 : 1;
  return (a, b) => sign * compareValues(getSortValue(a, col), getSortValue(b, col), col);
}

export function sortItems<T>(
  items: T[],
  sortState: SortState,
  columns: ColumnDef<T>[],
): T[] {
  const comparator = buildSortComparator(sortState, columns);
  if (!comparator) return items;
  return [...items].sort(comparator);
}