/**
 * FEATURES · validation
 * LAYER    · domain/validation
 * ──────────────────────────────────────────────────────────── */

export interface ColumnValidation {
  // ─── String ───
  minLength?: number;
  minLengthMessage?: string;
  maxLength?: number;
  maxLengthMessage?: string;
  pattern?: RegExp;
  patternMessage?: string;

  // ─── Number ───
  min?: number;
  minMessage?: string;
  max?: number;
  maxMessage?: string;

  // ─── Date ───
  minDate?: string | Date;
  maxDate?: string | Date;

  // ─── Custom ───
  /** sync validator — return error message or null */
  custom?: (
    value: unknown,
    values: Record<string, unknown>,
  ) => string | null;

  /** async validator — فقط روی submit اجرا می‌شود */
  customAsync?: (
    value: unknown,
    values: Record<string, unknown>,
  ) => Promise<string | null>;

  // ─── Required message override ───
  requiredMessage?: string;
}