/** FEATURES · excel-template · LAYER · domain/excel */
import * as XLSX from 'xlsx';
import type { ColumnDef } from '../columns/types';

export function downloadTemplate<T>(
  columns: ColumnDef<T>[],
  filename = 'template.xlsx',
  parentHeader?: string,
): void {
  const visibleColumns = columns.filter((c) => !c.hideInTable && c.editable !== false);
  const headers: Record<string, string> = {};

  for (const col of visibleColumns) {
    headers[col.label] = '';
  }
  if (parentHeader) headers[parentHeader] = '';

  const ws = XLSX.utils.json_to_sheet([headers], {
    header: [...visibleColumns.map((c) => c.label), ...(parentHeader ? [parentHeader] : [])],
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  XLSX.writeFile(wb, filename);
}