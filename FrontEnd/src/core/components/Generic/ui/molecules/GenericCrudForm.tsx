import React, { useEffect, useMemo, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import type { FormMode } from '../../slices/types';
import { normalizeValue } from '../../domain/columns/normalize';
import { FormField } from '../atoms/FormField';

interface GenericCrudFormProps<TDto extends BaseEntity> {
  mode: FormMode;
  columns: ColumnDef<TDto>[];
  selectionLists: Record<string, SelectionListDto[]>;
  initialValues?: Record<string, unknown>;
  fieldPermissions?: Record<string, boolean>;
  isSaving: boolean;
  error: string | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}

export function GenericCrudForm<TDto extends BaseEntity>({
  mode,
  columns,
  selectionLists,
  initialValues,
  isSaving,
  error,
  fieldPermissions,
  onSubmit,
  onCancel,
}: GenericCrudFormProps<TDto>) {
    const visibleColumns = useMemo(() => {
    return columns.filter((col) => {
      if (mode === 'add') {
        if (col.editableInAdd === false) return false;
        if (col.editableInAdd === true) return true;
        return col.editable !== false;
      }
      if (mode === 'edit' || mode === 'view') {
        if (col.editableInEdit === false) return false;
        if (col.editableInEdit === true) return true;
        return col.editable !== false;
      }
      return false;
    });
  }, [columns, mode]);

  const [values, setValues] = useState<Record<string, unknown>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const isViewMode = mode === 'view';
  useEffect(() => {
    const init: Record<string, unknown> = {};
    visibleColumns.forEach((col) => {
      const key = String(col.key);
      const v = initialValues?.[key];
      if (v !== undefined) {
        init[key] = v;
      } else if (col.type === 'multi-select' || col.type === 'taginput') {
        init[key] = [];
      } else if (col.type === 'boolean' || col.valueType === 'boolean') {
        init[key] = false;
      } else if (col.valueType === 'number') {
        init[key] = null;
      } else {
        init[key] = '';
      }
    });
    setValues(init);
    setTouched({});
  }, [initialValues, visibleColumns]);

  const setField = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const missingRequired = useMemo(() => {
    return visibleColumns.filter((col) => {
      if (!col.required) return false;
      const v = values[String(col.key)];
      if (v == null) return true;
      if (typeof v === 'string' && v.trim() === '') return true;
      if (Array.isArray(v) && v.length === 0) return true;
      return false;
    });
  }, [visibleColumns, values]);

    const canSubmit = isViewMode || (missingRequired.length === 0 && !isSaving);

    const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) {
      onCancel();
      return;
    }
    const allTouched: Record<string, boolean> = {};
    visibleColumns.forEach((c) => (allTouched[String(c.key)] = true));
    setTouched(allTouched);
    if (!canSubmit) return;

    const payload: Record<string, unknown> = { ...values };
    visibleColumns.forEach((col) => {
      const key = String(col.key);
      if (key in payload) {
        payload[key] = normalizeValue(col, payload[key]);
      }
    });

    onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-4 px-1">
        {visibleColumns.map((col) => {
          const key = String(col.key);
          const isInvalid =
            touched[key] && col.required && missingRequired.includes(col);
          return (
            <div key={key} className="flex flex-col gap-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {col.label}
                {col.required && <span className="text-red-500 mr-1">*</span>}
              </label>
              <div className={isInvalid ? 'ring-1 ring-red-400 rounded-lg' : ''}>
                <FormField
                  col={col}
                  value={values[key]}
                  onChange={(v) => setField(key, v)}
                  selectionLists={selectionLists}
                  disabled={isSaving || isViewMode || fieldPermissions?.[key] === false}
                />
              </div>
              {col.formHint && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {col.formHint}
                </p>
              )}
              {isInvalid && (
                <p className="text-xs text-red-500">این فیلد الزامی است.</p>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          type="button"
          onClick={isViewMode ? onCancel : onCancel}
          disabled={isSaving}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
        >
          {isViewMode ? 'بستن' : 'انصراف'}
        </button>
        {!isViewMode && (
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving
              ? 'در حال ارسال...'
              : mode === 'add'
                ? 'افزودن'
                : 'ذخیره تغییرات'}
          </button>
        )}
      </div>
    </form>
  );
}