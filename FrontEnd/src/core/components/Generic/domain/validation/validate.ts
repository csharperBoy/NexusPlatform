/**
 * FEATURES · validation
 * LAYER    · domain/validation
 * ──────────────────────────────────────────────────────────── */
import type { ColumnDef } from '../columns/types';

const DEFAULT_REQUIRED = 'این فیلد الزامی است.';

function isEmpty(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === 'string' && value.trim() === '') return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

function parseDate(v: string | Date): Date {
  return v instanceof Date ? v : new Date(v);
}

export function validateField<T>(
  col: ColumnDef<T>,
  value: unknown,
  values: Record<string, unknown>,
): string | null {
  // ─── skip: detail ───
  if (col.type === 'detail') return null;

  // ─── skip: render-only (بدون type، با render سفارشی) ───
  if (col.type == null && col.render) return null;

  // ─── required ───
  if (col.required) {
    if (isEmpty(value)) {
      return col.validation?.requiredMessage ?? DEFAULT_REQUIRED;
    }
  }

  // ─── empty but not required → skip ───
  if (isEmpty(value)) return null;

  const rules = col.validation;
  if (!rules) return null;

  // ─── string rules ───
  if (typeof value === 'string') {
    if (rules.minLength != null && value.length < rules.minLength) {
      return rules.minLengthMessage ?? `حداقل ${rules.minLength} کاراکتر`;
    }
    if (rules.maxLength != null && value.length > rules.maxLength) {
      return rules.maxLengthMessage ?? `حداکثر ${rules.maxLength} کاراکتر`;
    }
    if (rules.pattern && !rules.pattern.test(value)) {
      return rules.patternMessage ?? 'فرمت نامعتبر است.';
    }
  }

  // ─── number rules ───
  if (col.type === 'number' || col.valueType === 'number') {
    const num = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(num)) {
      return 'مقدار عددی نامعتبر است.';
    }
    if (rules.min != null && num < rules.min) {
      return rules.minMessage ?? `حداقل مقدار ${rules.min}`;
    }
    if (rules.max != null && num > rules.max) {
      return rules.maxMessage ?? `حداکثر مقدار ${rules.max}`;
    }
  }

  // ─── date rules ───
  if (col.type === 'date') {
    const dateVal = parseDate(String(value));
    if (isNaN(dateVal.getTime())) {
      return 'تاریخ نامعتبر است.';
    }
    if (rules.minDate) {
      const minD = parseDate(rules.minDate);
      if (dateVal < minD) {
        return `تاریخ باید بعد از ${String(rules.minDate).slice(0, 10)} باشد.`;
      }
    }
    if (rules.maxDate) {
      const maxD = parseDate(rules.maxDate);
      if (dateVal > maxD) {
        return `تاریخ باید قبل از ${String(rules.maxDate).slice(0, 10)} باشد.`;
      }
    }
  }

  // ─── custom sync ───
  if (rules.custom) {
    const err = rules.custom(value, values);
    if (err) return err;
  }

  return null;
}