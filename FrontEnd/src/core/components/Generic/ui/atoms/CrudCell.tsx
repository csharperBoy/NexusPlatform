/**
 * FEATURES · table-cell, validation
 * LAYER    · ui/atoms
 * ──────────────────────────────────────────────────────────── */
import React from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import { TagInput } from '@/core/components/Input/TagInput';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';
import { resolveColumnOptions } from '../../domain/columns/resolveOptions';

export interface CrudCellProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
  onFieldChange: (id: string, field: string, value: unknown) => void;
  /** پیام خطای validation — اگر تعریف شود، cell قرمز + متن زیر آن */
  error?: string;
}

function CrudCellInner<T extends BaseEntity>({
  col,
  item,
  selectionLists,
  onFieldChange,
  error,
}: CrudCellProps<T>) {
  const raw = (item as Record<string, unknown>)[String(col.key)];
  const options = resolveColumnOptions(col, selectionLists);

  // ─── readonly: skip error wrap ───
  if (col.editable === false) {
    if (col.render) return <>{col.render(raw, item)}</>;
    return (
      <span dir={col.dir || 'rtl'} className={col.className}>
        {String(raw ?? '')}
      </span>
    );
  }

  // ─── custom render without type ───
  if (col.render && col.type == null) {
    return <>{col.render(raw, item)}</>;
  }

  let content: React.ReactNode;

  if (col.type === 'select' || col.type === 'tree-select') {
    content = (
      <SearchableSelect
        options={options}
        value={raw == null ? '' : String(raw)}
        onChange={(sel) => onFieldChange(item.id, String(col.key), sel?.value ?? null)}
        placeholder={col.label}
      />
    );
  } else if (col.type === 'multi-select' || col.type === 'relation') {
    const ids = Array.isArray(raw)
      ? (raw as any[]).map((x) =>
          String(typeof x === 'object' && x != null ? x.id : x),
        )
      : [];
    content = (
      <SearchableMultiSelect
        options={options}
        value={ids}
        onChange={(ids) => onFieldChange(item.id, String(col.key), ids)}
        placeholder={col.label}
      />
    );
  } else if (col.type === 'taginput') {
    content = (
      <TagInput
        value={(raw as string[]) ?? []}
        onChange={(vals) => onFieldChange(item.id, String(col.key), vals)}
        placeholder={col.label}
      />
    );
  } else if (col.type === 'boolean' || col.valueType === 'boolean') {
    content = (
      <input
        type="checkbox"
        checked={!!raw}
        onChange={(e) => onFieldChange(item.id, String(col.key), e.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-blue-600"
      />
    );
  } else {
    content = (
      <input
        type={col.type === 'number' || col.valueType === 'number' ? 'number' : 'text'}
        value={raw == null ? '' : String(raw)}
        dir={col.dir || 'rtl'}
        onChange={(e) => onFieldChange(item.id, String(col.key), e.target.value)}
        className={`w-full rounded border border-gray-300 p-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
          col.className || ''
        }`}
      />
    );
  }

  // ─── همیشه wrapper یکسان — خطا فقط روی کلاس‌ها و <p> اثر می‌گذارد ───
  // (تغییر DOM structure باعث unmount/remount input → از دست رفتن فوکوس می‌شود)
  return (
    <div>
      <div className={error ? 'rounded-lg ring-1 ring-red-400' : undefined}>
        {content}
      </div>
      {error ? (
        <p className="text-xs text-red-500 mt-0.5">{error}</p>
      ) : null}
    </div>
  );
}

export const CrudCell = React.memo(CrudCellInner) as typeof CrudCellInner;