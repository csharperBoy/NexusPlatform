// src/modules/EPM/hooks/useIndicatorValueManagement.ts
import { useMemo } from 'react';
import type {
  IndicatorValueDto,
  CreateIndicatorValueCommand,
  UpdateIndicatorValueCommand,
} from '../models';
import { createIndicatorValueApi } from '../api/indicatorValueApi';

/**
 * storeConfig factory برای IndicatorValue — مبتنی بر masterId.
 * در `GenericMasterDetailPage.detail(masterId)` صدا زده می‌شود.
 */
export function createIndicatorValueStoreConfig(masterId: string) {
  return {
    api: createIndicatorValueApi(masterId),
    permissionMode: 'full' as const,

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

    initialPagination: {
      pageIndex: 0,
      pageSize: 20,
      totalCount: 0,
      mode: 'server' as const,
    },
  };
}

/** placeholder برای وقتی که masterId null است */
export function createIndicatorValuePlaceholderStoreConfig() {
  return {
    api: {} as any,
    permissionMode: 'full' as const,
    initialPagination: {
      pageIndex: 0,
      pageSize: 20,
      totalCount: 0,
      mode: 'server' as const,
    },
  };
}