import { createCrudApi } from '@/core/components/Generic';
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
} from '../models';

const baseApi = createCrudApi<IndicatorDto, CreateIndicatorCommand, UpdateIndicatorCommand>({
  moduleName: 'epm',
  resourcePath: 'Indicator',
  apiPrefix: '/api/epm',
});

export const IndicatorApi = { ...baseApi };