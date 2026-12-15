/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · readonly-rendering, persian-date-display
 * LAYER    · ui/atoms
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import {
  type ColumnDef,
  resolveColumnOptions,
  findOption,
  isoToJalaliDisplay,   // ← از domain/utils
} from '../../domain';

interface ReadonlyCellProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
  /** فقط برای relation — کلیک روی ellipsis یا +N */
  onOpenRelationManager?: (col: ColumnDef<T>, item: T) => void;
}

export function ReadonlyCell<T extends BaseEntity>({
  col,
  item,
  selectionLists,
  onOpenRelationManager,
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

  if (col.type === 'date') {
    if (!raw) return <span className="text-gray-400">—</span>;
    return (
      <span dir="ltr" className={cls}>
        {isoToJalaliDisplay(raw as any)}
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
      if (col.type === 'relation') {
    const cfg = col.relationConfig;
    if (!cfg) return <span className="text-gray-400">—</span>;

    // ─── ۱. داده‌ی preload از useCrudRelationData ───
    const preloaded = (item as any)[`${String(col.key)}__relationItems`] as
      | Array<{ id: string; title: string }>
      | undefined;

    let items: Array<{ id: string; title: string }>;
    let hasPending = false;

    if (preloaded !== undefined) {
      items = preloaded;
    } else {
      // ─── ۲. fallback: ids + displayField + selectionList ───
      const raw = (item as Record<string, unknown>)[String(col.key)];
      const ids = Array.isArray(raw) ? (raw as unknown[]).map(String) : [];

      const displayData = cfg.displayField
        ? ((item as any)[cfg.displayField] as Array<{ id: string; title: string }>) ?? []
        : [];
      const selectionList = selectionLists[cfg.selectionKey] ?? [];

      items = ids.map((id) => {
        const fromDisplay = displayData.find((d) => String(d.id) === id);
        if (fromDisplay) return { id, title: fromDisplay.title };
        const fromSelection = selectionList.find((o) => o.value === id);
        if (fromSelection) return { id, title: fromSelection.display || fromSelection.label };
        return { id, title: String(id) };
      });

      // اگر نه ids داریم نه preload → داده هنوز نیامده
      if (ids.length === 0 && !preloaded) {
        hasPending = true;
      }
    }

    const limit = cfg.displayLimit ?? 3;
    const shown = items.slice(0, limit);
    const hidden = items.length - shown.length;

    // ─── خالی یا در انتظار ───
    if (items.length === 0) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenRelationManager?.(col, item);
          }}
          className="inline-flex items-center gap-1 text-xs text-gray-400 hover:text-blue-600"
          title="مدیریت ارتباطات"
        >
          <span>{hasPending ? '…' : '—'}</span>
          <span className="opacity-60">⋯</span>
        </button>
      );
    }

    return (
      <div className="flex flex-wrap items-center gap-1">
        {shown.map((it) => (
          <span
            key={it.id}
            className="inline-flex items-center px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded text-xs font-medium"
            title={it.title}
          >
            {it.title}
          </span>
        ))}
        {hidden > 0 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenRelationManager?.(col, item);
            }}
            className="text-xs text-blue-600 hover:text-blue-800 font-medium"
          >
            +{hidden}
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenRelationManager?.(col, item);
          }}
          title="مدیریت"
          className="p-0.5 text-gray-400 hover:text-blue-600 rounded leading-none text-base"
        >
          ⋯
        </button>
      </div>
    );
  }
  return (
    <span dir={dir} className={cls}>
      {raw == null || raw === '' ? '—' : String(raw)}
    </span>
  );
}