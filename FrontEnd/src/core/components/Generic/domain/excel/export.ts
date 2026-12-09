/** FEATURES · excel-export · LAYER · domain/excel */
import * as XLSX from 'xlsx';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../columns/types';
import { resolveColumnOptions, findOption } from '../columns/resolveOptions';
import { isoToJalaliDisplay } from '../utils/jalaliDate';

function cellToString(
  raw: unknown,
  col: ColumnDef<any>,
  selectionLists: Record<string, SelectionListDto[]>,
): string {
  if (raw == null) return '';
  if (col.type === 'boolean' || col.valueType === 'boolean') return raw ? 'بله' : 'خیر';
  if (col.type === 'date') return isoToJalaliDisplay(raw as any);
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
  /** اگر تعریف شود، ستون والد به خروجی اضافه می‌شود (فقط درخت) */
  parentHeader?: string;
  /** کلید فیلد برای جستجوی والد — مثلاً 'code' */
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

  // برای lookup سریع والد بر اساس id
  const itemsById = new Map<string, T>();
  items.forEach((it) => itemsById.set(it.id, it));

  const dataArray = items.map((item) => {
    const row: Record<string, string> = {};

    for (const col of visibleColumns) {
      const raw = (item as Record<string, unknown>)[String(col.key)];
      row[col.label] = cellToString(raw, col, selectionLists);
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