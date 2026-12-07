/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · column-search-text, client-filters, persian-date-display
 * LAYER    · domain/columns
 * ────────────────────────────────────────────────────────────
 */
import type { SelectionListDto } from '../../api/entities';
import type { ColumnDef } from './types';
import { resolveColumnOptions, findOption } from './resolveOptions';
import { isoToJalaliDisplay } from '../utils/jalaliDate';

/**
 * استخراج متن قابل جستجو از یک سلول.
 *
 * - اگر `col.getFilterValue` تعریف شده باشد، از آن استفاده می‌کند.
 * - برای ستون date: هم شمسی و هم ISO (تا کاربر بتواند هر کدام را جستجو کند).
 * - برای ستون select/multi-select: به display/label تبدیل می‌شود.
 * - بقیه: String(raw).
 */
export function getColumnSearchText<T>(
  item: T,
  col: ColumnDef<T>,
  selectionLists: Record<string, SelectionListDto[]>,
): string {
  if (col.getFilterValue) {
    return col.getFilterValue(item) ?? '';
  }

  const raw = (item as Record<string, unknown>)[String(col.key)];
  if (raw == null) return '';

  // ─── تاریخ: هر دو شمسی و میلادی برای انعطاف در جستجو ───
  if (col.type === 'date') {
    const jalali = isoToJalaliDisplay(raw as any);
    const iso =
      raw instanceof Date
        ? raw.toISOString().slice(0, 10)
        : String(raw).slice(0, 10);
    return `${jalali} ${iso}`.trim();
  }

  const options = resolveColumnOptions(col, selectionLists);

  if (options.length > 0) {
    if (Array.isArray(raw)) {
      return raw
        .map((v) => {
          const id =
            typeof v === 'object' && v != null
              ? ((v as { id?: unknown }).id ?? v)
              : v;
          const opt = findOption(options, id);
          return opt ? opt.display || opt.label || String(id) : String(id);
        })
        .join(' ');
    }
    const opt = findOption(options, raw);
    return opt ? opt.display || opt.label || String(raw) : String(raw);
  }

  if (Array.isArray(raw)) {
    return raw
      .map((v) =>
        typeof v === 'object' && v != null
          ? String((v as { id?: unknown }).id ?? v)
          : String(v),
      )
      .join(' ');
  }

  return String(raw);
}