/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · persian-date-display, client-filters
 * LAYER    · domain/utils
 * ────────────────────────────────────────────────────────────
 */
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';

/**
 * تبدیل ISO Gregorian (یا Date) به شمسی برای نمایش و جستجو.
 * خروجی: "YYYY/MM/DD" به شمسی — مثلاً "1403/11/21"
 * در صورت خطا: همان ISO برمی‌گردد.
 */
export function isoToJalaliDisplay(
  iso: string | Date | null | undefined,
): string {
  if (!iso) return '';
  try {
    const isoStr = typeof iso === 'string' ? iso : iso.toISOString();
    return new DateObject({
      date: isoStr.slice(0, 10),
      calendar: gregorian,
      locale: gregorian_en,
    })
      .convert(persian, persian_fa)
      .format('YYYY/MM/DD');
  } catch {
    return typeof iso === 'string' ? iso.slice(0, 10) : '';
  }
}

/**
 * خروجی ISO برای ذخیره در بک‌اند.
 */
export function toIsoDateString(iso: string | Date | null | undefined): string {
  if (!iso) return '';
  try {
    return typeof iso === 'string'
      ? iso.slice(0, 10)
      : iso.toISOString().slice(0, 10);
  } catch {
    return '';
  }
}