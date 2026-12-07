/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · readonly-rendering, persian-date-display
 * LAYER    · ui/atoms
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';
import type { BaseEntity, SelectionListDto } from '../../api';
import { type ColumnDef, resolveColumnOptions, findOption } from '../../domain';

/** تبدیل ISO Gregorian به شمسی برای نمایش */
function isoToJalaliDisplay(iso: string): string {
  try {
    return new DateObject({
      date: iso.slice(0, 10),
      calendar: gregorian,
      locale: gregorian_en,
    })
      .convert(persian, persian_fa)
      .format('YYYY/MM/DD');
  } catch {
    return iso.slice(0, 10);
  }
}

interface ReadonlyCellProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
}

export function ReadonlyCell<T extends BaseEntity>({
  col,
  item,
  selectionLists,
}: ReadonlyCellProps<T>) {
  const raw = (item as Record<string, unknown>)[String(col.key)];

  if (col.render) return <>{col.render(raw, item)}</>;

  const cls = `text-sm text-gray-900 dark:text-gray-100 ${col.className ?? ''}`;
  const dir = col.dir || 'rtl';

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return (
      <input
        type="checkbox"
        checked={!!raw}
        disabled
        className="h-4 w-4 rounded border-gray-300 text-blue-600 opacity-70 cursor-default"
      />
    );
  }

  // ─── Persian date display ───
  if (col.type === 'date') {
    if (!raw) return <span className="text-gray-400">—</span>;
    return (
      <span dir="ltr" className={cls}>
        {isoToJalaliDisplay(String(raw))}
      </span>
    );
  }

  if (col.type === 'select' || col.type === 'tree-select') {
    const options = resolveColumnOptions(col, selectionLists);
    const opt = findOption(options, raw);
    const text = opt ? opt.display || opt.label : raw == null ? '' : String(raw);
    return (
      <span dir={dir} className={cls}>
        {text || '—'}
      </span>
    );
  }

  if (col.type === 'multi-select') {
    const options = resolveColumnOptions(col, selectionLists);
    const arr = Array.isArray(raw) ? raw : [];
    const texts = arr.map((v) => {
      const id = typeof v === 'object' && v != null ? (v as any).id : v;
      const opt = findOption(options, id);
      return opt ? opt.display || opt.label : String(id);
    });
    return (
      <span dir={dir} className={cls}>
        {texts.join('، ') || '—'}
      </span>
    );
  }

  if (col.type === 'taginput') {
    const arr = Array.isArray(raw) ? raw : [];
    return (
      <span dir={dir} className={cls}>
        {arr.join('، ') || '—'}
      </span>
    );
  }

  return (
    <span dir={dir} className={cls}>
      {raw == null || raw === '' ? '—' : String(raw)}
    </span>
  );
}