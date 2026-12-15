import { createCrudApi } from '@/core/components/Generic';
import { authPermissionsFetcher } from '@/core/api/authPermissions';
import type { IndicatorDto, CreateIndicatorCommand, UpdateIndicatorCommand } from '../models';

export const IndicatorApi = createCrudApi<IndicatorDto, CreateIndicatorCommand, UpdateIndicatorCommand>({
  moduleName: 'epm',
  resourcePath: 'Indicator',
  apiPrefix: '/api/epm',
  resourceKey: 'epm.indicator',
  permissionsFetcher: authPermissionsFetcher,
});