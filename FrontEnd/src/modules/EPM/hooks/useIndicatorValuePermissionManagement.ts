// src/modules/EPM/hooks/useIndicatorValuePermissionManagement.ts
import { useMemo } from 'react';
import type {
  IndicatorValuePermissionDto,
  CreateIndicatorValuePermissionCommand,
  UpdateIndicatorValuePermissionCommand,
} from '../models/IndicatorValuePermissionTypes';
import { IndicatorValuePermissionApi } from '../api/indicatorValuePermissionApi';
import { IndicatorApi } from '../api/indicatorApi';
import { CategoryApi } from '../api/categoryApi';
import { personApi } from '@/modules/HR/api/personApi';
import { postApi } from '@/modules/HR';

export function useIndicatorValuePermissionManagement() {
  const storeConfig = useMemo(
    () => ({
      api: IndicatorValuePermissionApi,
      permissionMode: 'full' as const,

      // ─── selection lists برای فرم ───
        selectionApis: {
        indicators: () => IndicatorApi.getSelectionList!(),
        persons: () => personApi.GetSelectionList(),
        posts: () => postApi.GetSelectionList(),
        },

      mapToCreate: (e: IndicatorValuePermissionDto): CreateIndicatorValuePermissionCommand => ({
        assigneeType: e.assigneeType,
        assigneeId: e.assigneeId,
        action: e.action,
        effect: e.effect,
        mode: (
                e.mode === 'Conditional' ? 'Conditional' :
                e.mode === 'ConditionalIndicator' ? 'ConditionalIndicator' :
                'Direct'
            ) as 'Direct' | 'Conditional' | 'ConditionalIndicator',
        indicatorId: e.indicatorId ?? null,
        conditionField: e.conditionField ?? null,
        conditionJoin: e.conditionJoin ?? null,
        conditionOperator: e.conditionOperator ?? null,
        conditionValue: e.conditionValue ?? null,
        effectiveFrom: e.effectiveFrom ?? null,
        expiresAt: e.expiresAt ?? null,
        isActive: e.isActive ?? true,
        description: e.description ?? null,
      }),

      mapToUpdate: (e: IndicatorValuePermissionDto): UpdateIndicatorValuePermissionCommand => ({
        effect: e.effect,
                mode: (
                e.mode === 'Conditional' ? 'Conditional' :
                e.mode === 'ConditionalIndicator' ? 'ConditionalIndicator' :
                'Direct'
            ) as 'Direct' | 'Conditional' | 'ConditionalIndicator',
        indicatorId: e.indicatorId ?? null,
        conditionField: e.conditionField ?? null,
        conditionJoin: e.conditionJoin ?? null,
        conditionOperator: e.conditionOperator ?? null,
        conditionValue: e.conditionValue ?? null,
        effectiveFrom: e.effectiveFrom ?? null,
        expiresAt: e.expiresAt ?? null,
        isActive: e.isActive ?? true,
        description: e.description ?? null,
      }),

      initialPagination: {
        pageIndex: 0,
        pageSize: 20,
        totalCount: 0,
        mode: 'server' as const,
      },
    }),
    [],
  );

  return { storeConfig };
}