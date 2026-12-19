// src/modules/EPM/hooks/useIndicatorValueManagement.ts
import type {
  IndicatorValueDto,
  CreateIndicatorValueCommand,
  UpdateIndicatorValueCommand,
} from '../models/IndicatorValueTypes';
import { IndicatorValueApi } from '../api/indicatorValueApi';

export function createIndicatorValueDetailConfig() {
  return {
    detailApi: IndicatorValueApi,
    title: 'مقادیر شاخص',
     mapToCreate: (e: IndicatorValueDto): CreateIndicatorValueCommand => ({
                type: e.type,
                lkpShift: String(e.lkpShift ?? ''),
                dateTime: String(e.dateTime ?? ''),
                value: Number(e.value ?? 0),
                valueCumulative: Number(e.valueCumulative ?? 0),
                description: e.description ?? null,
            }),
            mapToUpdate: (e: IndicatorValueDto): UpdateIndicatorValueCommand => ({
                id: e.id,
                type: e.type,
                lkpShift: String(e.lkpShift ?? ''),
                dateTime: String(e.dateTime ?? ''),
                value: Number(e.value ?? 0),
                valueCumulative: Number(e.valueCumulative ?? 0),
                description: e.description ?? null,
            }),
    initialPagination: { pageIndex: 0, pageSize: 20, totalCount: 0, mode: 'server' as const },
    permissionMode: 'full' as const,
  };
}