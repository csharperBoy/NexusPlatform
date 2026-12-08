/** FEATURES · excel-import, excel-export · LAYER · hooks */
import { useShallow } from 'zustand/react/shallow';
import { useCrudStore } from '../store/useCrudStore';
import type { BaseEntity } from '../api';
import type { ExcelSlice } from '../slices/types';

export function useCrudExcel<TDto extends BaseEntity, C = unknown, U = unknown, S = unknown>() {
  return useCrudStore<ExcelSlice<TDto>, ExcelSlice<TDto>>(
    useShallow((s) => ({
      isImporting: s.isImporting,
      isExporting: s.isExporting,
      excelError: s.excelError,
      excelSuccessMessage: s.excelSuccessMessage,
      importFromExcel: s.importFromExcel,
      exportToExcel: s.exportToExcel,
      downloadExcelTemplate: s.downloadExcelTemplate,
      clearExcelMessages: s.clearExcelMessages,
    })),
  );
}