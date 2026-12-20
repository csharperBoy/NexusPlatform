// src/modules/EPM/api/indicatorValuePermissionApi.ts
import { createCrudApi } from '@/core/components/Generic';
import { authPermissionsFetcher } from '@/core/api/authPermissions';
import type {
  IndicatorValuePermissionDto,
  CreateIndicatorValuePermissionCommand,
  UpdateIndicatorValuePermissionCommand,
} from '../models/IndicatorValuePermissionTypes';

export const IndicatorValuePermissionApi = createCrudApi<
  IndicatorValuePermissionDto,
  CreateIndicatorValuePermissionCommand,
  UpdateIndicatorValuePermissionCommand
>({
  moduleName: 'epm',
  resourcePath: 'IndicatorValuePermission',
  apiPrefix: '/api/epm',
  resourceKey: 'epm.indicatorvaluepermission',
  permissionsFetcher: authPermissionsFetcher,
});