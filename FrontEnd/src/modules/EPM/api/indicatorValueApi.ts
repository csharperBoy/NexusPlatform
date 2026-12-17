// src/modules/EPM/api/indicatorValueApi.ts
import { createMasterDetailApi } from '@/core/components/Generic';
import { authPermissionsFetcher } from '@/core/api/authPermissions';
import type {
  IndicatorValueDto,
  CreateIndicatorValueCommand,
  UpdateIndicatorValueCommand,
} from '../models/IndicatorValueTypes';

/**
 * API مشترک برای IndicatorValue — مثل IndicatorCategoryApi.
 * یک singleton؛ همه‌ی متدها masterId را به‌عنوان آرگومان اول می‌گیرند.
 */
export const IndicatorValueApi = createMasterDetailApi<
  IndicatorValueDto,
  CreateIndicatorValueCommand,
  UpdateIndicatorValueCommand
>({
  moduleName: 'epm',
  resourcePath: 'IndicatorValue',
  apiPrefix: '/api/epm',
  resourceKey: 'epm.indicatorvalue',
  permissionsFetcher: authPermissionsFetcher,
});