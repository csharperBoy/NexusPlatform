import React from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import { TagInput } from '@/core/components/Input/TagInput';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import { resolveColumnOptions } from '../../domain/columns/resolveOptions';

export interface CrudCellProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
  onFieldChange: (id: string, field: string, value: unknown) => void;
}

function CrudCellInner<T extends BaseEntity>({
  col,
  item,
  selectionLists,
  onFieldChange,
}: CrudCellProps<T>) {
  const raw = (item as Record<string, unknown>)[String(col.key)];
  const options = resolveColumnOptions(col, selectionLists);

  // ستون فقط‌خواندنی
  if (col.editable === false) {
    if (col.render) return <>{col.render(raw, item)}</>;
    return (
      <span dir={col.dir || 'rtl'} className={col.className}>
        {String(raw ?? '')}
      </span>
    );
  }

  // ستون با render سفارشی و بدون type — یعنی مقدار سفارشی
  if (col.render && col.type == null) {
    return <>{col.render(raw, item)}</>;
  }

  if (col.type === 'select' || col.type === 'tree-select') {
    return (
      <SearchableSelect
        options={options}
        value={raw == null ? '' : String(raw)}
        onChange={(sel) => onFieldChange(item.id, String(col.key), sel?.value ?? null)}
        placeholder={col.label}
      />
    );
  }

  if (col.type === 'multi-select') {
    const ids = Array.isArray(raw)
      ? (raw as any[]).map((x) =>
          String(typeof x === 'object' && x != null ? x.id : x),
        )
      : [];
    return (
      <SearchableMultiSelect
        options={options}
        value={ids}
        onChange={(ids) => onFieldChange(item.id, String(col.key), ids)}
        placeholder={col.label}
      />
    );
  }

  if (col.type === 'taginput') {
    return (
      <TagInput
        value={(raw as string[]) ?? []}
        onChange={(vals) => onFieldChange(item.id, String(col.key), vals)}
        placeholder={col.label}
      />
    );
  }

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return (
      <input
        type="checkbox"
        checked={!!raw}
        onChange={(e) => onFieldChange(item.id, String(col.key), e.target.checked)}
        className="h-4 w-4 rounded border-gray-300 text-blue-600"
      />
    );
  }
  if (col.type === 'date') {
    return (
      <input
        type="date"
        value={raw == null ? '' : String(raw).slice(0, 10)}
        onChange={(e) => onFieldChange(item.id, String(col.key), e.target.value)}
        className={`w-full rounded border border-gray-300 p-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
          col.className || ''
        }`}
      />
    );
  }
  return (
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

export const CrudCell = React.memo(CrudCellInner) as typeof CrudCellInner;