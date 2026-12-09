import type { SelectionListDto } from '../../api/entities';
import type { ColumnDef } from './types';
import { normalizePersianText } from '../utils/normalizeText';

/**
 * گرفتن گزینه‌های یک ستون:
 *  - اول `staticOptions` (اگر موجود باشد)
 *  - در غیر این صورت از `selectionLists` با `selectionKey`
 *  - در غیر این صورت: آرایه خالی
 */
export function resolveColumnOptions<T>(
  col: ColumnDef<T>,
  selectionLists: Record<string, SelectionListDto[]> | undefined,
): SelectionListDto[] {
  if (col.staticOptions) return col.staticOptions;
  if (col.selectionKey && selectionLists?.[col.selectionKey]) {
    return selectionLists[col.selectionKey];
  }
  return [];
}

/**
 * پیدا کردن یک گزینه بر اساس value.
 * از مقایسه‌ی String استفاده می‌کند تا تفاوت number/string مشکلی نسازد.
 */
export function findOption(
  options: SelectionListDto[],
  value: unknown,
): SelectionListDto | undefined {
  if (value == null) return undefined;
  const v = String(value);
  return options.find((o) => String(o.value) === v);
}

/**
 * پیدا کردن ID گزینه بر اساس متن (label/display/value) — برای ایمپورت اکسل.
 * اگر پیدا نشود، null برمی‌گرداند.
 */
export function findOptionId(
  options: SelectionListDto[],
  raw: string,
): string | null {
  const t = normalizePersianText(raw);
  if (!t) return null;

  const found = options.find((o) => {
    if (normalizePersianText(o.value) === t) return true;
    if (o.display && normalizePersianText(o.display) === t) return true;
    if (o.label && normalizePersianText(o.label) === t) return true;
    return false;
  });

  return found ? found.value : null;
}