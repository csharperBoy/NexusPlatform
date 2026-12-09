/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · form-modal, custom-form-renderers
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { type ReactNode } from 'react';
import type { BaseEntity, SelectionListDto } from '../../api/entities';
import type { ColumnDef } from '../../domain/columns/types';
import type { FormMode } from '../../slices/types';
import { GenericCrudForm } from '../molecules/GenericCrudForm';

interface CrudFormModalProps<TDto extends BaseEntity> {
  open: boolean;
  mode: FormMode;
  columns: ColumnDef<TDto>[];
  selectionLists: Record<string, SelectionListDto[]>;
  initialValues?: Record<string, unknown>;
  fieldPermissions?: Record<string, boolean>;
  isSaving: boolean;
  error: string | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onClose: () => void;

  /** اگر داده شود، جایگزین فرم استاندارد می‌شود (بدنه فقط، chrome از ما) */
  formBody?: ReactNode;
}

export function CrudFormModal<TDto extends BaseEntity>({
  open,
  mode,
  columns,
  selectionLists,
  initialValues,
  fieldPermissions,
  isSaving,
  error,
  onSubmit,
  onClose,
  formBody,
}: CrudFormModalProps<TDto>) {
  if (!open) return null;

    const title =
    mode === 'add'
      ? 'افزودن رکورد جدید'
      : mode === 'edit'
        ? 'ویرایش رکورد'
        : mode === 'view'
          ? 'مشاهده رکورد'
          : '';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90vh] rounded-xl bg-white shadow-xl dark:bg-gray-800 flex flex-col">
        <h3 className="mt-6 mb-4 mx-6 text-lg font-bold text-gray-900 dark:text-white shrink-0">
          {title}
        </h3>
        <div className="px-6 pb-6 overflow-y-auto min-h-0">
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
              onCancel={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
}