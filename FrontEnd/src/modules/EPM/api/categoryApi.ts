import { createCrudApi } from '@/core/components/Generic';
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from '../models';

const baseApi = createCrudApi<CategoryDto, CreateCategoryCommand, UpdateCategoryCommand>({
  moduleName: 'epm',
  resourcePath: 'Category',
  apiPrefix: '/api/epm',
});

/** CategoryApi = پایه + متدهای خاص Category (آینده) */
export const CategoryApi = { ...baseApi };