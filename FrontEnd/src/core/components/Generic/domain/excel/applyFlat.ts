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

  if (raw instanceof Date) {
    if (isNaN(raw.getTime())) return null;
    return raw.toISOString().slice(0, 10);
  }

  const s = normalizePersianDigits(String(raw).trim());
  if (!s) return null;

  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);

  const m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})/);
  if (!m) return null;

  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);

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

/** مقایسه‌ی هوشمند دو تاریخ — فقط بخش date (بدون time/format) */
function sameDateOnly(a: unknown, b: unknown): boolean {
  const sa = String(a ?? '').slice(0, 10);
  const sb = String(b ?? '').slice(0, 10);
  if (!sa && !sb) return true;
  return sa === sb;
}

/** مقایسه‌ی مجموعه‌ها بدون توجه به ترتیب */
function sameIdSet(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const sa = [...a].sort();
  const sb = [...b].sort();
  for (let i = 0; i < sa.length; i++) {
    if (sa[i] !== sb[i]) return false;
  }
  return true;
}

export function convertCellValue(
  raw: unknown,
  col: ColumnDef<any>,
  selectionLists: Record<string, SelectionListDto[]>,
): unknown {
  if (raw == null || raw === '') return null;

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    const s = String(raw).toLowerCase().trim();
    return ['true', '1', 'yes', 'بله', 'فعال', 'درست', 'دارد'].includes(s);
  }

  if (col.type === 'select' || col.type === 'tree-select') {
    const options = resolveColumnOptions(col, selectionLists);
    const id = findOptionId(options, String(raw));
    if (id == null) return null;
    return normalizeValue(col, id);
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

  if (col.type === 'multi-select' || col.type === 'taginput') {
    const sep = col.excelSeparator ?? /[،,;؛|]/;
    const parts = String(raw)
      .split(sep)
      .map((s) => s.trim())
      .filter(Boolean);
    if (col.type === 'taginput') return parts;
    const options = resolveColumnOptions(col, selectionLists);
    return parts
      .map((p) => findOptionId(options, p))
      .filter((v): v is string => v != null);
  }

  if (col.type === 'date') {
    const result = parseDateValue(raw);
    if (result == null) {
      console.warn('[excel-import] date parse failed:', { col: col.key, raw });
    }
    return result;
  }

  if (col.valueType === 'number' || col.type === 'number') {
    const s = normalizePersianDigits(String(raw ?? '').trim());
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }

  return String(raw).trim();
}

export async function applyFlatRows<T extends BaseEntity>(
  rows: Record<string, unknown>[],
  currentItems: T[],
  columns: ColumnDef<T>[],
  selectionLists: Record<string, SelectionListDto[]>,
  matchKey: string,
  getCreateDefaults?: () => Record<string, unknown>,
): Promise<FlatApplyResult<T>> {
  const snapshot = currentItems.map((it) => ({ ...it }));
  const idxByMatch = new Map<string, number>();
  snapshot.forEach((it, idx) => {
    const v = (it as any)[matchKey];
    if (v != null && String(v).trim() !== '') {
      idxByMatch.set(String(v).trim(), idx);
    }
  });

  // ─── fetch current relations for existing items ───
  const relationCols = columns.filter(
    (c) => c.type === 'relation' && c.relationConfig?.associationApi,
  );
  const currentRelations: Record<string, Record<string, string[]>> = {};

  if (relationCols.length > 0) {
    const existingIds = snapshot
      .filter((it) => !String(it.id).startsWith('temp-'))
      .map((it) => String(it.id));

    if (existingIds.length > 0) {
      await Promise.all(
        relationCols.map(async (col) => {
          try {
            const direction = col.relationConfig!.direction ?? 'rights';
            const map = direction === 'lefts'
              ? await col.relationConfig!.associationApi.getLeftsBatch(existingIds)
              : await col.relationConfig!.associationApi.getRightsBatch(existingIds);
            currentRelations[String(col.key)] = {};
            for (const [id, rights] of Object.entries(map)) {
              currentRelations[String(col.key)][id] = rights.map((r) => r.value);
            }
          } catch (e) {
            console.error('[applyFlatRows] fetch relations failed:', col.key, e);
          }
        }),
      );
    }
  }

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
      // ─── NEW ITEM ───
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
      // ─── EXISTING ITEM ───
      const target = snapshot[existingIdx] as any;
      let changed = false;

      for (const col of columns) {
        if (String(col.key) === matchKey) continue;
        if (col.editable === false) continue;

        // ══════ RELATION ══════
        if (col.type === 'relation') {
          const key = findColumnKeyInRow(row, col);
          if (!key) continue;

          const raw = row[key];
          const currentIds = currentRelations[String(col.key)]?.[String(target.id)] ?? [];

          if (raw == null || raw === '') {
            // empty cell → clear
            if (currentIds.length > 0) {
              target[String(col.key)] = [];
              changed = true;
            } else if (Array.isArray(target[String(col.key)]) && (target[String(col.key)] as unknown[]).length > 0) {
              // target already had staged IDs (previous import) → clear
              target[String(col.key)] = [];
              changed = true;
            }
            continue;
          }

          const newVal = convertCellValue(raw, col, selectionLists) as string[];

          // ─── order-independent compare ───
          if (!sameIdSet(currentIds, newVal)) {
            target[String(col.key)] = newVal;
            changed = true;
          }
          continue;
        }

        // ══════ DATE ══════
        if (col.type === 'date') {
          const key = findColumnKeyInRow(row, col);
          if (!key) continue;
          const raw = row[key];
          if (raw == null || raw === '') continue;
          const newVal = convertCellValue(raw, col, selectionLists);

          // ─── compare date-only (ignore time / format) ───
          if (!sameDateOnly(target[String(col.key)], newVal)) {
            target[String(col.key)] = newVal;
            changed = true;
          }
          continue;
        }

        // ══════ OTHER (text, number, boolean, select, multi-select, taginput) ══════
        const key = findColumnKeyInRow(row, col);
        if (!key) continue;
        const raw = row[key];
        if (raw == null || raw === '') continue;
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