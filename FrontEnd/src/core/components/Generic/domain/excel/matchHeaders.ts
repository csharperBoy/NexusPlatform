/** FEATURES · excel-import · LAYER · domain/excel */
import type { ColumnDef } from '../columns/types';

export function findColumnKeyInRow(
  row: Record<string, unknown>,
  col: ColumnDef<any>,
): string | undefined {
  const headers = [
    col.label.toLowerCase(),
    ...((col.excelHeaders ?? []) as string[]).map((h) => h.toLowerCase()),
    String(col.key).toLowerCase(),
  ];
  return Object.keys(row).find((k) => headers.includes(k.trim().toLowerCase()));
}