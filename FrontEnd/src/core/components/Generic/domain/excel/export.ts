/**
 * FEATURES · excel-export, relation-column
 * LAYER    · domain/excel
 * ──────────────────────────────────────────────────────────── */
import * as XLSX from 'xlsx';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../columns/types';
import { resolveColumnOptions, findOption } from '../columns/resolveOptions';
import { isoToJalaliDisplay } from '../utils/jalaliDate';

function cellToString<T extends BaseEntity>(
  item: T,
  col: ColumnDef<T>,
  selectionLists: Record<string, SelectionListDto[]>,
): string {
  // ─── relation FIRST (item.categoryIds در DTO نیست) ───
  if (col.type === 'relation') {
    const enriched = (item as any)[`${String(col.key)}__relationItems`] as
      | Array<{ id: string; title: string }>
      | undefined;
    if (Array.isArray(enriched) && enriched.length > 0) {
      return enriched
        .map((it) => it.title)
        .filter(Boolean)
        .join('، ');
    }
    const raw = (item as Record<string, unknown>)[String(col.key)];
    const options = resolveColumnOptions(col, selectionLists);
    return (Array.isArray(raw) ? raw : [])
      .map((v) => {
        const id = typeof v === 'object' && v != null ? (v as any).id : v;
        const opt = findOption(options, id);
        return opt?.display ?? opt?.label ?? String(id);
      })
      .filter(Boolean)
      .join('، ');
  }

  const raw = (item as Record<string, unknown>)[String(col.key)];
  if (raw == null) return '';

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return raw ? 'بله' : 'خیر';
  }

  if (col.type === 'date') {
    return isoToJalaliDisplay(raw as any);
  }

  if (col.type === 'select' || col.type === 'tree-select') {
    const opt = findOption(resolveColumnOptions(col, selectionLists), raw);
    return opt?.display ?? opt?.label ?? String(raw);
  }

  if (col.type === 'multi-select') {
    const options = resolveColumnOptions(col, selectionLists);
    return (Array.isArray(raw) ? raw : [])
      .map((v) => {
        const id = typeof v === 'object' && v != null ? (v as any).id : v;
        const opt = findOption(options, id);
        return opt?.display ?? opt?.label ?? String(id);
      })
      .filter(Boolean)
      .join('، ');
  }

  if (col.type === 'taginput') {
    return (Array.isArray(raw) ? raw : []).join('، ');
  }

  return String(raw);
}

export interface ExportToXlsxOptions {
  parentHeader?: string;
  matchKey?: string;
}

export function exportToXlsx<T extends BaseEntity>(
  items: T[],
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
  filename = 'export.xlsx',
  options?: ExportToXlsxOptions,
): void {
  const visibleColumns = columns.filter((c) => !c.hideInTable);
  const showParent = !!options?.parentHeader;
  const matchKey = options?.matchKey;

  const itemsById = new Map<string, T>();
  items.forEach((it) => itemsById.set(it.id, it));

  const dataArray = items.map((item) => {
    const row: Record<string, string> = {};
    for (const col of visibleColumns) {
      row[col.label] = cellToString(item, col, selectionLists);
    }

    if (showParent) {
      const parentId = (item as any).parentId as string | null | undefined;
      let parentValue = '';
      if (parentId && matchKey) {
        const parentItem = itemsById.get(parentId);
        if (parentItem) {
          parentValue = String((parentItem as any)[matchKey] ?? '');
        }
      }
      row[options!.parentHeader!] = parentValue;
    }

    return row;
  });

  const headerLabels = [
    ...visibleColumns.map((c) => c.label),
    ...(showParent ? [options!.parentHeader!] : []),
  ];

  const ws = XLSX.utils.json_to_sheet(dataArray, { header: headerLabels });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, filename);
}

/**
 * برای export: آیتم‌های relation را از سرور بگیر و `__relationItems` را populate کن.
 */
export async function enrichItemsForExport<T extends BaseEntity>(
  items: T[],
  columns: ColumnDef<T>[],
): Promise<T[]> {
  const relationCols = columns.filter(
    (c) => c.type === 'relation' && c.relationConfig?.associationApi,
  );
  if (relationCols.length === 0 || items.length === 0) return items;

  const nonTempIds = items
    .filter((it) => !String(it.id).startsWith('temp-'))
    .map((it) => it.id);

  if (nonTempIds.length === 0) return items;

  const result = items.map((it) => ({ ...it }));

  await Promise.all(
    relationCols.map(async (col) => {
      try {
        const direction = col.relationConfig!.direction ?? 'rights';
        const map = direction === 'lefts'
          ? await col.relationConfig!.associationApi.getLeftsBatch(nonTempIds)
          : await col.relationConfig!.associationApi.getRightsBatch(nonTempIds);
        result.forEach((item) => {
          const rights = map[item.id];
          if (rights !== undefined) {
            (item as any)[`${String(col.key)}__relationItems`] = rights.map((s) => ({
              id: s.value,
              title: s.display || s.label || s.value,
            }));
          }
        });
      } catch (e) {
        console.error('[excel-export] enrich failed for column:', col.key, e);
      }
    }),
  );

  return result;
}