/** FEATURES · excel-export · LAYER · domain/excel */
import * as XLSX from 'xlsx';
import type { SelectionListDto } from '../../api';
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

export function exportToXlsx<T>(
  items: T[],
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
  filename = 'export.xlsx',
): void {
  const visibleColumns = columns.filter((c) => !c.hideInTable);

  const dataArray = items.map((item) => {
    const row: Record<string, string> = {};
    for (const col of visibleColumns) {
      const raw = (item as Record<string, unknown>)[String(col.key)];
      row[col.label] = cellToString(raw, col, selectionLists);
    }
    return row;
  });

  const ws = XLSX.utils.json_to_sheet(dataArray, {
    header: visibleColumns.map((c) => c.label),
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, filename);
}