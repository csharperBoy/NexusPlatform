/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · persian-text-normalization, client-filters
 * LAYER    · domain/utils
 * ────────────────────────────────────────────────────────────
 */

/**
 * نرمال‌سازی متن فارسی برای مقایسه در جستجو.
 *
 * مشکلات رایج فارسی که حل می‌کند:
 * - ي (عربی U+064A) vs ی (فارسی U+06CC)  →  ی
 * - ك (عربی U+0643) vs ک (فارسی U+06A9)  →  ک
 * - ة (عربی) vs ه  →  ه
 * - أ، إ، آ، ٱ vs ا  →  ا
 * - اعراب (فتحه/کسره/ضمه/سکون/تشدید/تنوین)
 * - کشیده (tatweel)
 * - ZWNJ (نیم‌فاصله)  →  حذف (نه space)
 * - ارقام فارسی/عربی  →  ASCII
 * - فاصله‌های تکراری  →  یک فاصله
 * - lowerCase (برای کلمات انگلیسی/لاتین)
 */
export function normalizePersianText(text: string | null | undefined): string {
  if (!text) return '';
  return text
    // حروف ی/ک/ه
    .replace(/[\u064A\u0649]/g, '\u06CC')  // ي ى → ی
    .replace(/\u0643/g, '\u06A9')          // ك → ک
    .replace(/\u0629/g, '\u0647')          // ة → ه
    // الف
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')  // آ أ إ ٱ → ا
    // اعراب (فتحه، کسره، ضمه، سکون، تشدید، تنوین، ...)
    .replace(/[\u064B-\u0652]/g, '')
    // کشیده
    .replace(/\u0640/g, '')
    // ZWNJ (نیم‌فاصله)
    .replace(/\u200C/g, '')
    // ارقام فارسی → ASCII
    .replace(/[\u06F0-\u06F9]/g, (d) =>
      String(d.charCodeAt(0) - 0x06F0),
    )
    // ارقام عربی → ASCII
    .replace(/[\u0660-\u0669]/g, (d) =>
      String(d.charCodeAt(0) - 0x0660),
    )
    // فاصله‌های تکراری → یک فاصله
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}