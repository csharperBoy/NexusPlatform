import { useMemo } from 'react';
import type { CategoryDto, CreateCategoryCommand, UpdateCategoryCommand } from '../models';
import { CategoryApi } from '../api/categoryApi';
import { IndicatorApi } from '../api/indicatorApi';

export function useCategoryManagement() {
  const storeConfig = useMemo(
    () => ({
      api: CategoryApi,
      permissionMode: 'full' as const,   // ← فعال‌سازی row-level permissions
      excelMatchKey: 'code',
      excelParentHeader: 'والد',  
      excelExportFilename: 'categories.xlsx',
      //  maxDepth: 5,
      mapToCreate: (e: CategoryDto): CreateCategoryCommand => ({
        title: String(e.title ?? ''),
        code: String(e.code ?? ''),
        orderNum: Number(e.orderNum ?? 0),
        parentId: e.parentId ?? null,
        description: e.description ?? null,
      }),
      mapToUpdate: (e: CategoryDto): UpdateCategoryCommand => ({
        id: e.id,
        title: e.title ?? null,
        code: e.code ?? null,
        orderNum: e.orderNum ?? null,
        parentId: e.parentId ?? null,
        description: e.description ?? null,
      }),
      selectionApis: {
        indicators: () => IndicatorApi.getSelectionList!(),
      },
    }),
    [],
  );

  return { storeConfig };
}