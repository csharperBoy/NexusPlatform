/**
 * FEATURES · generic-crud-form, form-modal, form-page, relation-column,
 *            detail-column, view-mode, staged-detail, validation
 * LAYER    · ui/molecules
 * ──────────────────────────────────────────────────────────── */
import React, { useEffect, useMemo, useState } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api';
import type { ColumnDef } from '../../domain/columns/types';
import type { FormMode } from '../../slices/types';
import { normalizeValue } from '../../domain/columns/normalize';
import { validateField } from '../../domain/validation';
import { FormField } from '../atoms/FormField';
import { DetailModalField } from '../atoms/DetailModalField';
import { CrudRelationManagerModal } from '../organisms/CrudRelationManagerModal';
import { CrudDetailManagerModal } from '../organisms/CrudDetailManagerModal';

interface GenericCrudFormProps<TDto extends BaseEntity> {
  mode: FormMode;
  columns: ColumnDef<TDto>[];
  selectionLists: Record<string, SelectionListDto[]>;
  initialValues?: Record<string, unknown>;
  fieldPermissions?: Record<string, boolean>;
  isSaving: boolean;
  error: string | null;
  onSubmit: (
    data: Record<string, unknown>,
    pendingDetails?: Record<string, any[]>,
  ) => void;
  onCancel: () => void;
}

export function GenericCrudForm<TDto extends BaseEntity>({
  mode,
  columns,
  selectionLists,
  initialValues,
  fieldPermissions,
  isSaving,
  error,
  onSubmit,
  onCancel,
}: GenericCrudFormProps<TDto>) {
  const isViewMode = mode === 'view';
  const isAddMode = mode === 'add';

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
  const [asyncErrors, setAsyncErrors] = useState<Record<string, string>>({});
  const [isValidating, setIsValidating] = useState(false);
  const [relationModal, setRelationModal] = useState<{ col: ColumnDef<TDto> } | null>(null);
  const [detailModal, setDetailModal] = useState<{ col: ColumnDef<TDto> } | null>(null);
  const [detailItems, setDetailItems] = useState<Record<string, any[]>>({});
  const [detailRefreshTick, setDetailRefreshTick] = useState(0);
  const [pendingDetails, setPendingDetails] = useState<Record<string, any[]>>({});

  useEffect(() => {
    const init: Record<string, unknown> = {};
    visibleColumns.forEach((col) => {
      if (col.type === 'detail') return;
      const key = String(col.key);
      const v = initialValues?.[key];
      if (v !== undefined) {
        init[key] = v;
      } else if (
        col.type === 'multi-select' ||
        col.type === 'taginput' ||
        col.type === 'relation'
      ) {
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
    setAsyncErrors({});
    setPendingDetails({});
  }, [initialValues, visibleColumns]);

  useEffect(() => {
    if (mode !== 'edit' && mode !== 'view') {
      setDetailItems({});
      return;
    }
    const parentId = initialValues?.id as string | undefined;
    if (!parentId) return;

    const detailCols = columns.filter(
      (c) => c.type === 'detail' && c.detailConfig?.detailApi,
    );
    if (detailCols.length === 0) return;

    let cancelled = false;
    Promise.all(
      detailCols.map(async (col) => {
        try {
          const map = await col.detailConfig!.detailApi.getListBatch([parentId]);
          return { colKey: String(col.key), items: map[parentId] ?? [] };
        } catch {
          return { colKey: String(col.key), items: [] };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next: Record<string, any[]> = {};
      results.forEach((r) => { next[r.colKey] = r.items; });
      setDetailItems(next);
    });

    return () => { cancelled = true; };
  }, [mode, initialValues?.id, columns, detailRefreshTick]);

  // ─── live sync validation ───
  const syncErrors = useMemo<Record<string, string>>(() => {
    const errs: Record<string, string> = {};
    for (const col of visibleColumns) {
      if (col.type === 'detail') continue;
      const key = String(col.key);
      if (fieldPermissions?.[key] === false) continue;
      const err = validateField(col, values[key], values);
      if (err) errs[key] = err;
    }
    return errs;
  }, [visibleColumns, values, fieldPermissions]);

  // combined: sync overrides async
  const errors = useMemo(
    () => ({ ...asyncErrors, ...syncErrors }),
    [asyncErrors, syncErrors],
  );

  const setField = (key: string, value: unknown) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setTouched((prev) => ({ ...prev, [key]: true }));
    if (key in asyncErrors) {
      setAsyncErrors((prev) => {
        const { [key]: _, ...rest } = prev;
        return rest;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isViewMode) {
      onCancel();
      return;
    }
    if (isSaving || isValidating) return;

    // touch all
    const allTouched: Record<string, boolean> = {};
    visibleColumns.forEach((c) => {
      if (c.type !== 'detail') allTouched[String(c.key)] = true;
    });
    setTouched(allTouched);

    // sync validation
    if (Object.keys(syncErrors).length > 0) return;

    // async validation (only if any column has customAsync)
    const asyncCols = visibleColumns.filter(
      (c) =>
        c.type !== 'detail' &&
        c.validation?.customAsync &&
        fieldPermissions?.[String(c.key)] !== false,
    );
    if (asyncCols.length > 0) {
      setIsValidating(true);
      setAsyncErrors({});
      const newErrors: Record<string, string> = {};
      try {
        for (const col of asyncCols) {
          const key = String(col.key);
          const err = await col.validation!.customAsync!(values[key], values);
          if (err) newErrors[key] = err;
        }
      } finally {
        setIsValidating(false);
      }
      if (Object.keys(newErrors).length > 0) {
        setAsyncErrors(newErrors);
        return;
      }
    }

    // build payload
    const payload: Record<string, unknown> = { ...values };
    visibleColumns.forEach((col) => {
      if (col.type === 'detail') return;
      const key = String(col.key);
      if (key in payload) {
        payload[key] = normalizeValue(col, payload[key]);
      }
    });

    const detailsToPass =
      isAddMode && Object.keys(pendingDetails).length > 0
        ? pendingDetails
        : undefined;

    onSubmit(payload, detailsToPass);
  };

  const parentTitleForModal = useMemo(() => {
    const titleKey = columns.find((c) => String(c.key) === 'title')
      ? 'title'
      : columns.find((c) => String(c.key) === 'name')
        ? 'name'
        : null;
    const t = titleKey ? String(values[titleKey] ?? '') : '';
    if (t) return t;
    if (mode === 'add') return 'رکورد جدید';
    if (mode === 'view') return 'مشاهده رکورد';
    return 'ویرایش رکورد';
  }, [values, columns, mode]);

  const parentIdForModal = (initialValues?.id as string | undefined) ?? null;

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-4 px-1">
          {visibleColumns.map((col) => {
            const key = String(col.key);
            const isDetail = col.type === 'detail';
            const isRelationModal =
              col.type === 'relation' && col.relationConfig?.mode !== 'inline';

            if (isDetail) {
              const colEditable = !isViewMode && fieldPermissions?.[key] !== false;
              const items = isAddMode
                ? pendingDetails[key] ?? []
                : detailItems[key] ?? [];

              return (
                <div key={key} className="flex flex-col gap-1">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {col.label}
                  </label>
                  <DetailModalField
                    col={col}
                    items={items}
                    disabled={isSaving}
                    onOpenManager={() => setDetailModal({ col })}
                  />
                  {col.formHint && (
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {col.formHint}
                    </p>
                  )}
                </div>
              );
            }

            const isInvalid = touched[key] && !!errors[key];

            const fieldDisabled = isRelationModal
              ? isSaving
              : isSaving || isViewMode || fieldPermissions?.[key] === false;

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
                    disabled={fieldDisabled}
                    onOpenRelationManager={(c) => setRelationModal({ col: c })}
                  />
                </div>
                {col.formHint && (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {col.formHint}
                  </p>
                )}
                {isInvalid && (
                  <p className="text-xs text-red-500">{errors[key]}</p>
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
            onClick={onCancel}
            disabled={isSaving || isValidating}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
          >
            {isViewMode ? 'بستن' : 'انصراف'}
          </button>
          {!isViewMode && (
            <button
              type="submit"
              disabled={isSaving || isValidating}
              className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {isSaving
                ? 'در حال ارسال...'
                : isValidating
                  ? 'در حال بررسی...'
                  : mode === 'add'
                    ? 'افزودن'
                    : 'ذخیره تغییرات'}
            </button>
          )}
        </div>
      </form>

      {relationModal && (() => {
        const colKey = String(relationModal.col.key);
        const currentIds = (values[colKey] as string[] | undefined) ?? [];
        const colEditable = !isViewMode && fieldPermissions?.[colKey] !== false;

        return (
          <CrudRelationManagerModal<TDto>
            open
            parentTitle={parentTitleForModal}
            col={relationModal.col}
            selectionLists={selectionLists}
            editable={colEditable}
            parentId={parentIdForModal ?? undefined}
            isStaged
            initialIds={currentIds}
            onApply={(ids) => {
              setField(colKey, ids);
              setRelationModal(null);
            }}
            onClose={() => setRelationModal(null)}
          />
        );
      })()}

      {detailModal && (() => {
        const colKey = String(detailModal.col.key);
        const colEditable = !isViewMode && fieldPermissions?.[colKey] !== false;
        const isStaged = isAddMode;

        return (
          <CrudDetailManagerModal<TDto>
            open
            parentId={isStaged ? null : parentIdForModal}
            parentTitle={parentTitleForModal}
            col={detailModal.col}
            selectionLists={selectionLists}
            editable={colEditable}
            isStaged={isStaged}
            initialItems={isStaged ? pendingDetails[colKey] ?? [] : undefined}
            onApply={
              isStaged
                ? (items) =>
                    setPendingDetails((prev) => ({
                      ...prev,
                      [colKey]: items,
                    }))
                : undefined
            }
            onClose={() => setDetailModal(null)}
            onChanged={
              !isStaged
                ? () => setDetailRefreshTick((t) => t + 1)
                : undefined
            }
          />
        );
      })()}
    </>
  );
}