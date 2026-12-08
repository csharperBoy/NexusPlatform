/** FEATURES · excel-import · LAYER · domain/excel */
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../columns/types';
import type { FlatApplyResult } from './types';
import { findColumnKeyInRow } from './matchHeaders';
import { resolveColumnOptions, findOptionId } from '../columns/resolveOptions';

export function convertCellValue(
  raw: unknown,
  col: ColumnDef<any>,
  selectionLists: Record<string, SelectionListDto[]>,
): unknown {
  if (col.type === 'boolean' || col.valueType === 'boolean') {
    const s = String(raw).toLowerCase();
    return ['true', '1', 'yes', 'بله', 'فعال', 'درست'].includes(s);
  }
  if (col.valueType === 'number' || col.type === 'number') {
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  }
  if (col.type === 'select' || col.type === 'tree-select') {
    const options = resolveColumnOptions(col, selectionLists);
    return findOptionId(options, String(raw)) ?? null;
  }
  if (col.type === 'multi-select' || col.type === 'taginput') {
    const sep = col.excelSeparator ?? /[،,;؛|]/;
    const parts = String(raw).split(sep).map((s) => s.trim()).filter(Boolean);
    if (col.type === 'taginput') return parts;
    const options = resolveColumnOptions(col, selectionLists);
    return parts.map((p) => findOptionId(options, p)).filter(Boolean);
  }
  if (col.type === 'date') {
    const s = String(raw);
    // Excel Date object or string — normalize to YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
    if (raw instanceof Date) {
      return raw.toISOString().slice(0, 10);
    }
    return s;
  }
  return String(raw).trim();
}

export function applyFlatRows<T extends BaseEntity>(
  rows: Record<string, unknown>[],
  currentItems: T[],
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
  matchKey: string,
  getCreateDefaults?: () => Record<string, unknown>,
): FlatApplyResult<T> {
  const snapshot = currentItems.map((it) => ({ ...it }));
  const idxByMatch = new Map<string, number>();
  snapshot.forEach((it, idx) => {
    const v = (it as any)[matchKey];
    if (v != null && String(v).trim() !== '') {
      idxByMatch.set(String(v).trim(), idx);
    }
  });

  const addedIds: string[] = [];
  const updatedIds: string[] = [];
  let skipped = 0;

  const matchCol =
    columns.find((c) => String(c.key) === matchKey) ??
    ({ key: matchKey, label: matchKey, excelHeaders: [] } as ColumnDef<T>);

  for (const row of rows) {
    const mkKey = findColumnKeyInRow(row, matchCol);
    if (!mkKey) {
      skipped++;
      continue;
    }
    const matchVal = String(row[mkKey] ?? '').trim();
    if (!matchVal) {
      skipped++;
      continue;
    }

    const existingIdx = idxByMatch.get(matchVal);

    if (existingIdx == null) {
      const tempId = `temp-excel-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
      const draft: Record<string, unknown> = { id: tempId };
      const defaults = getCreateDefaults?.() ?? {};
      Object.assign(draft, defaults);

      for (const col of columns) {
        if (col.editable === false) continue;
        if (String(col.key) === matchKey) {
          draft[String(col.key)] = matchVal;
          continue;
        }
        const key = findColumnKeyInRow(row, col);
        if (!key) continue;
        const raw = row[key];
        if (raw == null || raw === '') continue;
        draft[String(col.key)] = convertCellValue(raw, col, selectionLists);
      }

      snapshot.push(draft as T);
      idxByMatch.set(matchVal, snapshot.length - 1);
      addedIds.push(tempId);
    } else {
      const target = snapshot[existingIdx] as any;
      let changed = false;
      for (const col of columns) {
        if (String(col.key) === matchKey) continue;
        if (col.editable === false) continue;
        const key = findColumnKeyInRow(row, col);
        if (!key) continue;
        const raw = row[key];
        if (raw == null) continue;
        const newVal = convertCellValue(raw, col, selectionLists);
        if (JSON.stringify(target[String(col.key)]) !== JSON.stringify(newVal)) {
          target[String(col.key)] = newVal;
          changed = true;
        }
      }
      if (changed) updatedIds.push(String(target.id));
    }
  }

  return { items: snapshot, addedIds, updatedIds, skipped };
}