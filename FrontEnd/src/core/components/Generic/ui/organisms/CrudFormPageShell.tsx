/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · form-page, custom-form-renderers
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import type { FormMode } from '../../slices/types';
import { GenericCrudForm } from '../molecules/GenericCrudForm';

interface CrudFormPageShellProps<TDto extends BaseEntity> {
  mode: FormMode;
  title?: string;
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
  formBody?: ReactNode;
}

export function CrudFormPageShell<TDto extends BaseEntity>({
  mode,
  title,
  columns,
  selectionLists,
  initialValues,
  fieldPermissions,
  isSaving,
  error,
  onSubmit,
  onCancel,
  formBody,
}: CrudFormPageShellProps<TDto>) {
   const heading =
    title ??
    (mode === 'add'
      ? 'افزودن رکورد جدید'
      : mode === 'edit'
        ? 'ویرایش رکورد'
        : mode === 'view'
          ? 'مشاهده رکورد'
          : '');

  return (
    <div className="mx-auto max-w-3xl">
      {/* ─── Header با back button ─── */}
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="flex items-center justify-center w-9 h-9 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
          title="بازگشت"
        >
          {/* فلش راست در RTL = بازگشت */}
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M14 5l7 7m0 0l-7 7m7-7H3"
            />
          </svg>
        </button>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          {heading}
        </h2>
      </div>

      {/* ─── Card ─── */}
      <div className="rounded-xl bg-white p-6 shadow-sm dark:bg-gray-800">
        {formBody ?? (
          <GenericCrudForm
            mode={mode}
            columns={columns}
            selectionLists={selectionLists}
            initialValues={initialValues}
            fieldPermissions={fieldPermissions}
            isSaving={isSaving}
            error={error}
            onSubmit={onSubmit}
            onCancel={onCancel}
          />
        )}
      </div>
    </div>
  );
}