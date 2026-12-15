// src/modules/EPM/api/indicatorValueApi.ts
import { createMasterDetailCrudApi } from '@/core/components/Generic/api';
import { authPermissionsFetcher } from '@/core/api/authPermissions';
import type {
  IndicatorValueDto,
  CreateIndicatorValueCommand,
  UpdateIndicatorValueCommand,
} from '../models';

export function createIndicatorValueApi(masterId: string) {
  return createMasterDetailCrudApi<
    IndicatorValueDto,
    CreateIndicatorValueCommand,
    UpdateIndicatorValueCommand
  >({
    moduleName: 'epm',
    resourcePath: 'IndicatorValue',
    apiPrefix: '/api/epm',
    masterId,
    resourceKey: 'epm.indicatorvalue',
    permissionsFetcher: authPermissionsFetcher,
  });
}