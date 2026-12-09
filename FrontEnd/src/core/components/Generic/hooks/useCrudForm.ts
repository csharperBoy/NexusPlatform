import { useShallow } from 'zustand/react/shallow';
import type { BaseEntity } from '../api/entities';
import type { FormSlice } from '../slices/types';
import { useCrudStore } from '../store/useCrudStore';

export function useCrudForm<TDto extends BaseEntity, C, U, S = unknown>() {
  return useCrudStore<FormSlice<TDto>, FormSlice<TDto>>(
    useShallow((s) => ({
      formMode: s.formMode,
      formTarget: s.formTarget,
      formParentId: s.formParentId,
      formPresentation: s.formPresentation,
      isFormSaving: s.isFormSaving,
      formError: s.formError,
      openAddForm: s.openAddForm,
      openEditForm: s.openEditForm,
      openViewForm: s.openViewForm,   // ← NEW
      closeForm: s.closeForm,
      setFormPresentation: s.setFormPresentation,
      submitForm: s.submitForm,
    })),
  );
}