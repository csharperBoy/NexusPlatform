/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · custom-form-renderers, form-modal, form-page
 * LAYER    · types
 * ────────────────────────────────────────────────────────────
 */
import type { ReactNode } from 'react';
import type { BaseEntity, SelectionListDto } from '../api/entities';
import type { ColumnDef } from '../domain/columns/types';

/**
 * context داده‌شده به renderForm/renderFormModal/renderFormPage.
 * کاربر می‌تواند UI را آزادانه بسازد ولی logic (submit، permissions،
 * offline queue) از Generic باقی می‌ماند.
 */
export interface FormRenderContext<TDto extends BaseEntity> {
  mode: 'add' | 'edit' | 'view';  
  formTarget: TDto | null;
  formParentId: string | null;

  initialValues?: Record<string, unknown>;
  fieldPermissions?: Record<string, boolean>;

  columns: ColumnDef<TDto>[];
  selectionLists: Record<string, SelectionListDto[]>;

  isSaving: boolean;
  error: string | null;

  /**
   * ارسال داده به بک‌اند.
   * - در mode='add' → api.create
   * - در mode='edit' → api.update
   * - permission checks اعمال می‌شود
   * - offline queue پشتیبانی می‌شود
   */
  onSubmit: (
  data: Record<string, unknown>,
  pendingDetails?: Record<string, any[]>,
) => void | Promise<void>;

  /** بستن فرم بدون ذخیره */
  onCancel: () => void;
}

export type FormRenderer<TDto extends BaseEntity> = (
  ctx: FormRenderContext<TDto>,
) => ReactNode;