import React from 'react';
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
  isSaving: boolean;
  error: string | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}

/**
 * پوسته‌ی صفحه‌ی فرم برای وقتی که presentation='page' است.
 * معمولاً داخل یک route جداگانه رندر می‌شود.
 * برای MVP در قالب یک کارت بزرگ در وسط صفحه نمایش داده می‌شود؛
 * بعداً می‌توان آن را به layout واقعی وصل کرد.
 */
export function CrudFormPageShell<TDto extends BaseEntity>({
  mode,
  title,
  columns,
  selectionLists,
  initialValues,
  isSaving,
  error,
  onSubmit,
  onCancel,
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
        <GenericCrudForm
          mode={mode}
          columns={columns}
          selectionLists={selectionLists}
          initialValues={initialValues}
          isSaving={isSaving}
          error={error}
          onSubmit={onSubmit}
          onCancel={onCancel}
        />
      </div>
    </div>
  );
}