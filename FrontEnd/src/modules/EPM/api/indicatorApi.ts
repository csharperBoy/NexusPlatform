//src/modules/EPM/api/indicatorApi.ts
import { createCrudApi } from '@/core/components/Generic';
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
} from '../models';

const baseApi = createCrudApi<
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand
>({
  moduleName: 'epm',
  resourcePath: 'Indicator',
  apiPrefix: '/api/epm',
});

/**
 * IndicatorApi = CrudApi پایه + متدهای خاص Indicator.
 * در آینده هر متدی که خارج از CRUD عمومی نیاز بود، اینجا اضافه می‌شود.
 */
export const IndicatorApi = {
  ...baseApi,

  // مثال برای آینده:
  // reorder: async (ids: string[]) => { ... },
};
