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
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;

  /** اگر داده شود، جایگزین فرم استاندارد می‌شود (بدنه فقط، chrome از ما) */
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
        : '');

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="rounded-xl bg-white p-6 shadow-sm dark:bg-gray-800">
        <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-white">
          {heading}
        </h2>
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