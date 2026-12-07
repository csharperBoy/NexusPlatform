/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · server-side-filters
 * LAYER    · ui/molecules
 * ────────────────────────────────────────────────────────────
 */
import React, { useEffect, useRef, useState } from 'react';
import type { SelectionListDto } from '../../api';
import type { ServerFilterDef, ServerFilterType } from '../../types/serverFilters';
import { resolveColumnOptions } from '../../domain';
import { SearchableSelect } from '@/core/components/Selection/SearchableSelect';
import { SearchableMultiSelect } from '@/core/components/Selection/SearchableMultiSelect';
import { PersianDatePicker } from './PersianDatePicker';

// ─── inline SVG icons ───
const SearchIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    />
  </svg>
);

const SpinnerIcon = ({ className = 'w-4 h-4 animate-spin' }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
  </svg>
);

interface CrudServerFilterBarProps {
  filters: ServerFilterDef[];
  values: Record<string, unknown>;
  mode?: 'auto' | 'manual';
  onChange: (key: string, value: unknown) => void;
  onApply: (values: Record<string, unknown>) => void;
  onClear: () => void;
  selectionLists: Record<string, SelectionListDto[]>;
  isLoading?: boolean;
}

interface FilterFieldProps {
  def: ServerFilterDef;
  value: unknown;
  onChange: (value: unknown) => void;
  onEnter?: () => void;
  selectionLists: Record<string, SelectionListDto[]>;
}

function FilterField({ def, value, onChange, onEnter, selectionLists }: FilterFieldProps) {
  const options = resolveColumnOptions(
    {
      key: def.key,
      label: def.label,
      selectionKey: def.selectionKey,
      staticOptions: def.staticOptions,
    },
    selectionLists,
  );

  if (def.type === 'select') {
    return (
      <SearchableSelect
        options={options}
        value={value == null ? '' : String(value)}
        onChange={(sel) => onChange(sel?.value ?? null)}
        placeholder={def.placeholder ?? def.label}
      />
    );
  }

  if (def.type === 'multi-select') {
    const ids = Array.isArray(value) ? (value as string[]) : [];
    return (
      <SearchableMultiSelect
        options={options}
        value={ids}
        onChange={(ids) => onChange(ids)}
        placeholder={def.placeholder ?? def.label}
      />
    );
  }

  if (def.type === 'boolean') {
    return (
      <select
        value={value == null ? '' : String(value)}
        onChange={(e) => {
          const v = e.target.value;
          onChange(v === '' ? null : v === 'true');
        }}
        className="w-full rounded border border-gray-300 p-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
      >
        <option value="">همه</option>
        <option value="true">بله</option>
        <option value="false">خیر</option>
      </select>
    );
  }

  if (def.type === 'date') {
    return (
      <PersianDatePicker
        value={value == null ? null : String(value)}
        onChange={(iso) => onChange(iso)}
        placeholder={def.placeholder ?? def.label}
      />
    );
  }

  if (def.type === 'number') {
    return (
      <input
        type="number"
        value={value == null ? '' : String(value)}
        onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onEnter) {
            e.preventDefault();
            onEnter();
          }
        }}
        placeholder={def.placeholder ?? def.label}
        className="w-full rounded border border-gray-300 p-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
      />
    );
  }

  return (
    <input
      type="text"
      value={value == null ? '' : String(value)}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && onEnter) {
          e.preventDefault();
          onEnter();
        }
      }}
      placeholder={def.placeholder ?? def.label}
      className="w-full rounded border border-gray-300 p-2 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
    />
  );
}

export function CrudServerFilterBar({
  filters,
  values,
  mode = 'auto',
  onChange,
  onApply,
  onClear,
  selectionLists,
  isLoading,
}: CrudServerFilterBarProps) {
  const [localValues, setLocalValues] = useState<Record<string, unknown>>(values);
  const debounceRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    setLocalValues(values);
  }, [values]);

  const handleChange = (key: string, value: unknown, type: ServerFilterType) => {
    setLocalValues((prev) => ({ ...prev, [key]: value }));

    if (mode === 'manual') return;

    if (type === 'text' || type === 'number') {
      clearTimeout(debounceRef.current[key]);
      debounceRef.current[key] = setTimeout(() => onChange(key, value), 300);
    } else {
      onChange(key, value);
    }
  };

  const handleApply = () => {
    onApply(localValues);
  };

  const handleClear = () => {
    setLocalValues({});
    onClear();
  };

  const hasAnyValue = Object.values(localValues).some(
    (v) => v != null && v !== '' && !(Array.isArray(v) && v.length === 0),
  );

  if (filters.length === 0) return null;

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900/50">
      <div className="flex flex-wrap items-end gap-3">
        {filters.map((def) => (
          <div
            key={def.key}
            className="flex flex-col gap-1 min-w-[180px] flex-1 max-w-[280px]"
          >
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">
              {def.label}
            </label>
            <FilterField
              def={def}
              value={localValues[def.key]}
              onChange={(v) => handleChange(def.key, v, def.type)}
              onEnter={mode === 'manual' ? handleApply : undefined}
              selectionLists={selectionLists}
            />
          </div>
        ))}

        {hasAnyValue && (
          <button
            type="button"
            onClick={handleClear}
            disabled={isLoading}
            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            پاک‌کردن
          </button>
        )}

        {mode === 'manual' && (
          <button
            type="button"
            onClick={handleApply}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? <SpinnerIcon /> : <SearchIcon />}
            {isLoading ? 'در حال جستجو...' : 'جستجو'}
          </button>
        )}
      </div>
    </div>
  );
}