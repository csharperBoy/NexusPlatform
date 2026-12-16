/**
 * FEATURES · relation-column, inline-mode
 * LAYER    · ui/atoms
 */
import React from 'react';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';

interface RelationInlineFieldProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  item: T;
  selectionLists: Record<string, SelectionListDto[]>;
  disabled: boolean;
  onFieldChange: (id: string, field: string, value: unknown) => void;
}

export function RelationInlineField<T extends BaseEntity>({
  col,
  item,
  selectionLists,
  disabled,
  onFieldChange,
}: RelationInlineFieldProps<T>) {
  const cfg = col.relationConfig!;
  const key = String(col.key);
  const options = selectionLists[cfg.selectionKey] ?? [];

  // Direct value (staged) if user edited, else from cache (initial fetch)
  const directValue = (item as any)[key] as string[] | undefined;
  const cache = (item as any)[`${key}__relationItems`] as
    | { id: string; title: string }[]
    | undefined;
  const value = directValue ?? (cache?.map((c) => c.id) ?? []);

  return (
    <SearchableMultiSelect
      options={options}
      value={value}
      onChange={(ids) => onFieldChange(item.id, key, ids)}
      placeholder={col.label}
      disabled={disabled}
    />
  );
}