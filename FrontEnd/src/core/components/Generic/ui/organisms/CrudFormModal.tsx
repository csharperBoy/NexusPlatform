import React from 'react';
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
  isSaving: boolean;
  error: string | null;
  onSubmit: (data: Record<string, unknown>) => void;
  onClose: () => void;
}

export function CrudFormModal<TDto extends BaseEntity>({
  open,
  mode,
  columns,
  selectionLists,
  initialValues,
  isSaving,
  error,
  onSubmit,
  onClose,
}: CrudFormModalProps<TDto>) {
  if (!open) return null;

  const title =
    mode === 'add' ? 'افزودن رکورد جدید' : mode === 'edit' ? 'ویرایش رکورد' : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl dark:bg-gray-800">
        <h3 className="mb-4 text-lg font-bold text-gray-900 dark:text-white">
          {title}
        </h3>
        <GenericCrudForm
          mode={mode}
          columns={columns}
          selectionLists={selectionLists}
          initialValues={initialValues}
          isSaving={isSaving}
          error={error}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </div>
    </div>
  );
}