import { useMemo } from 'react';
import type { IndicatorDto, CreateIndicatorCommand, UpdateIndicatorCommand } from '../models';
import { IndicatorApi } from '../api/indicatorApi';
import { CategoryApi } from '../api/categoryApi';
export function useIndicatorManagement() {
  const storeConfig = useMemo(
    () => ({
      api: IndicatorApi,
      permissionMode: 'full' as const,
        excelMatchKey: 'code',   // ← ستون کلیدی برای upsert
      excelExportFilename: 'indicators.xlsx',
      selectionApis: {
          categories: () => CategoryApi.getSelectionList!(),
        },
      // initialPagination: { pageIndex: 0, pageSize: 20, totalCount: 0, mode: 'client' as const },
      initialPagination: {
        pageIndex: 0,
        pageSize: 20,
        totalCount: 0,
        mode: 'server' as const,
      },
      mapToCreate: (e: IndicatorDto): CreateIndicatorCommand => ({
        title: String(e.title ?? ''),
        code: String(e.code ?? ''),
        type: e.type,
        manuality: e.manuality,
        desirability: e.desirability,
        isCurrent: e.isCurrent,
        measure: e.measure,
        period: e.period,
        effectiveFrom: e.effectiveFrom ?? null,
        effectiveTo: e.effectiveTo ?? null,
        formula: e.formula ?? null,
        lkpForm: e.lkpForm ?? null,
        description: e.description ?? null,
        categoryIds: e.categoryIds ?? [],
        }),
        mapToUpdate: (e: IndicatorDto): UpdateIndicatorCommand => ({
          id: e.id,
          title: e.title ?? null,
          code: e.code ?? null,
          type: e.type,
          manuality: e.manuality,
          desirability: e.desirability,
          isCurrent: e.isCurrent,
          measure: e.measure,
          period: e.period,
          effectiveFrom: e.effectiveFrom ?? null,
          effectiveTo: e.effectiveTo ?? null,
          formula: e.formula ?? null,
          lkpForm: e.lkpForm ?? null,
          description: e.description ?? null,
        
        categoryIds: e.categoryIds ?? [],
      }),
    }),
    [],
  );

  return { storeConfig };
}