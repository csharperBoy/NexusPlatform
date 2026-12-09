/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · form-field, form-modal, form-page, view-mode
 * LAYER    · ui/atoms
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import { TagInput } from '@/core/components/Input/TagInput';
import type { ColumnDef } from '../../domain/columns/types';
import { resolveColumnOptions } from '../../domain/columns/resolveOptions';
import type { SelectionListDto } from '../../api/entities';
import { PersianDatePicker } from '../molecules/PersianDatePicker';

interface FormFieldProps<T> {
  col: ColumnDef<T>;
  value: unknown;
  onChange: (value: unknown) => void;
  selectionLists: Record<string, SelectionListDto[]>;
  disabled?: boolean;
}

export function FormField<T>({
  col,
  value,
  onChange,
  selectionLists,
  disabled,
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
        disabled={disabled}   // ← NEW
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
        disabled={disabled}   // ← NEW
      />
    );
  }

  if (col.type === 'taginput') {
    return (
      <div className={disabled ? 'pointer-events-none opacity-60' : ''}>
        <TagInput
          value={(value as string[]) ?? []}
          onChange={(vals) => onChange(vals)}
          placeholder={placeholder}
        />
      </div>
    );
  }

  if (col.type === 'boolean' || col.valueType === 'boolean') {
    return (
      <label
        htmlFor={fieldId}
        className="inline-flex items-center gap-2 cursor-pointer"
      >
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