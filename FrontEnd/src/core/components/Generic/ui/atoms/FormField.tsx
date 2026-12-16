/**
 * FEATURES · form-field, form-modal, form-page, view-mode, relation-column
 * LAYER    · ui/atoms
 */
import React from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import { TagInput } from '@/core/components/Input/TagInput';
import type { ColumnDef } from '../../domain/columns/types';
import { resolveColumnOptions } from '../../domain/columns/resolveOptions';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import { PersianDatePicker } from '../molecules/PersianDatePicker';
import { RelationModalField } from './RelationModalField';
interface FormFieldProps<T extends BaseEntity> {
  col: ColumnDef<T>;
  value: unknown;
  onChange: (value: unknown) => void;
  selectionLists: Record<string, SelectionListDto[]>;
  disabled?: boolean;
  onOpenRelationManager?: (col: ColumnDef<T>) => void;
}

export function FormField<T extends BaseEntity>({
  col,
  value,
  onChange,
  selectionLists,
  disabled,
  onOpenRelationManager,
}: FormFieldProps<T>) {
  const key = String(col.key);
  const options = resolveColumnOptions(col, selectionLists);
  const placeholder = col.formPlaceholder ?? col.label;
  const fieldId = `form-field-${key}`;

  const commonInputClass =
    'w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed';

  if (col.type === 'select' || col.type === 'tree-select') {
    return (
      <SearchableSelect
        options={options}
        value={value == null ? '' : String(value)}
        onChange={(sel) => onChange(sel?.value ?? null)}
        placeholder={placeholder}
        disabled={disabled}
      />
    );
  }

  if (col.type === 'multi-select') {
    const ids = Array.isArray(value)
      ? (value as any[]).map((x) =>
          String(typeof x === 'object' && x != null ? x.id : x),
        )
      : [];
    return (
      <SearchableMultiSelect
        options={options}
        value={ids}
        onChange={(ids) => onChange(ids)}
        placeholder={placeholder}
        disabled={disabled}
      />
    );
  }

  // ─── relation: mode-dependent ───
  if (col.type === 'relation') {
    const mode = col.relationConfig?.mode ?? 'modal';
    const ids = Array.isArray(value) ? (value as string[]).map(String) : [];

    if (mode === 'inline') {
      return (
        <SearchableMultiSelect
          options={options}
          value={ids}
          onChange={(ids) => onChange(ids)}
          placeholder={placeholder}
          disabled={disabled}
        />
      );
    }

    // modal mode: tags + ⋯ that opens manager modal
    return (
      <RelationModalField
        col={col}
        value={ids}
        selectionLists={selectionLists}
        disabled={!!disabled}
        onOpenManager={() => onOpenRelationManager?.(col)}
      />
    );
  }

  if (col.type === 'taginput') {
    return (
      <TagInput
        value={(value as string[]) ?? []}
        onChange={(vals) => onChange(vals)}
        placeholder={placeholder}
        disabled={disabled}
      />
    );
  }

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return (
      <label htmlFor={fieldId} className="inline-flex items-center gap-2 cursor-pointer">
        <input
          id={fieldId}
          type="checkbox"
          checked={!!value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="h-4 w-4 rounded border-gray-300 text-blue-600 disabled:opacity-60 disabled:cursor-not-allowed"
        />
        <span className="text-sm text-gray-700 dark:text-gray-300">{placeholder}</span>
      </label>
    );
  }

  if (col.type === 'date') {
    return (
      <PersianDatePicker
        value={value == null ? null : String(value)}
        onChange={(iso) => onChange(iso)}
        placeholder={placeholder}
        disabled={disabled}
        className={col.className}
      />
    );
  }

  return (
    <input
      id={fieldId}
      type={col.type === 'number' || col.valueType === 'number' ? 'number' : 'text'}
      value={value == null ? '' : String(value)}
      disabled={disabled}
      dir={col.dir || 'rtl'}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={`${commonInputClass} ${col.className || ''}`}
    />
  );
}