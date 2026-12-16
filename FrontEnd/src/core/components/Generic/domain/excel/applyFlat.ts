/**
 * FEATURES · excel-import
 * LAYER    · domain/excel */
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../columns/types';
import type { FlatApplyResult } from './types';
import { findColumnKeyInRow } from './matchHeaders';
import { resolveColumnOptions, findOptionId } from '../columns/resolveOptions';
import { normalizeValue } from '../columns/normalize';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

function normalizePersianDigits(s: string): string {
  return s
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
}

function parseDateValue(raw: unknown): string | null {
  if (raw == null) return null;

  // Excel Date object
  if (raw instanceof Date) {
    if (isNaN(raw.getTime())) return null;
    return raw.toISOString().slice(0, 10);
  }

  const s = normalizePersianDigits(String(raw).trim());
  if (!s) return null;

  // ISO (2025-02-09)
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

  // Slash format (1405/09/17 or 2025/02/09 or 1405/9/17)
  const m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);

  // Jalali years are 1300-1500; Gregorian 1900-2100. Auto-detect.
  const isGregorian = year > 1700;
  const inputCalendar = isGregorian ? gregorian : persian;
  const inputLocale = isGregorian ? gregorian_en : persian_fa;

  try {
    const d = new DateObject({
      year,
      month,
      day,
      calendar: inputCalendar,
      locale: inputLocale,
    });
    return d.convert(gregorian, gregorian_en).format('YYYY-MM-DD');
  } catch {
    return null;
  }
}

export function convertCellValue(
  raw: unknown,
  col: ColumnDef<any>,
  selectionLists: Record<string, SelectionListDto[]>,
): unknown {
  if (raw == null || raw === '') return null;

  // ─── ۱. boolean ───
  if (col.type === 'boolean' || col.valueType === 'boolean') {
    const s = String(raw).toLowerCase().trim();
    return ['true', '1', 'yes', 'بله', 'فعال', 'درست', 'دارد'].includes(s);
  }

  // ─── ۲. select BEFORE number (چون select ممکن است valueType: number داشته باشد) ───
  if (col.type === 'select' || col.type === 'tree-select') {
    const options = resolveColumnOptions(col, selectionLists);
    const id = findOptionId(options, String(raw));
    if (id == null) {
      console.warn('[excel-import] select not matched:', {
        col: col.key,
        raw,
        options: options.map((o) => ({ v: o.value, l: o.label, d: o.display })),
      });
      return null;
    }
    return normalizeValue(col, id);   // اگر valueType: number → عدد
  }

  if (col.type === 'relation') {
    const sep = col.excelSeparator ?? /[،,;؛|]/;
    const parts = String(raw)
      .split(sep)
      .map((s) => s.trim())
      .filter(Boolean);
    const options = resolveColumnOptions(col, selectionLists);
    return parts.map((p) => findOptionId(options, p)).filter(Boolean);
  }
  
  // ─── ۳. multi-select / taginput ───
  if (col.type === 'multi-select' || col.type === 'taginput') {
    const sep = col.excelSeparator ?? /[،,;؛|]/;
    const parts = String(raw).split(sep).map((s) => s.trim()).filter(Boolean);
    if (col.type === 'taginput') return parts;
    const options = resolveColumnOptions(col, selectionLists);
    return parts
      .map((p) => findOptionId(options, p))
      .filter((v): v is string => v != null);
  }

  // ─── ۴. date ───
  if (col.type === 'date') {
    const result = parseDateValue(raw);
    if (result == null) {
      console.warn('[excel-import] date parse failed:', { col: col.key, raw });
    }
    return result;
  }

  // ─── ۵. number (فقط اگر type مشخصی نداشت یا type=number) ───
  if (col.valueType === 'number' || col.type === 'number') {
    const n = Number(normalizePersianDigits(String(raw)));
    return Number.isFinite(n) ? n : null;
  }

  // ─── ۶. بقیه (text) ───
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