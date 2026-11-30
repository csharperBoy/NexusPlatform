import type { ColumnDef } from './types';

/**
 * نرمال‌سازی مقدار یک فیلد بر اساس `valueType` ستون.
 *
 * - `number`  → '' / null / 'null' / undefined → null؛ NaN → null؛ در غیر این صورت Number
 * - `boolean` → !!value
 * - `string`  → همان مقدار (بدون تغییر)
 *
 * اگر ستون پیدا نشود، مقدار بدون تغییر برمی‌گردد.
 *
 * @param col ستون متناظر با فیلد (اگر نباشد، value بدون تغییر)
 * @param value مقدار خام از input/event
 * @returns مقدار نرمال‌شده
 */
export function normalizeValue<T>(
  col: ColumnDef<T> | undefined,
  value: unknown,
): unknown {
  if (!col) return value;

  const valueType = col.valueType ?? 'string';

  if (valueType === 'number') {
    if (value === '' || value === null || value === undefined || value === 'null') {
      return null;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  if (valueType === 'boolean') {
    return !!value;
  }

  return value;
}