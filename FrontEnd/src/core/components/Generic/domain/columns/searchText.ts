import type { SelectionListDto } from '../../api/entities';
import type { ColumnDef } from './types';
import { resolveColumnOptions, findOption } from './resolveOptions';

/**
 * استخراج متن قابل جستجو از یک سلول.
 *
 * - اگر `col.getFilterValue` تعریف شده باشد، از آن استفاده می‌کند.
 * - در غیر این صورت:
 *    • اگر ستون options داشته باشد (static یا dynamic)، مقدار را به display/label تبدیل می‌کند.
 *    • اگر مقدار آرایه باشد (multi-select)، هر عنصر را resolve و با فاصله به هم می‌چسباند.
 *    • در غیر این صورت، String(raw).
 *
 * برای multi-select با آرایه‌ای از آبجکت‌ها ({ id, title }), از .id استفاده می‌کند.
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