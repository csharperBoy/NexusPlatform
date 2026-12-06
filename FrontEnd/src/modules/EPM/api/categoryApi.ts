import { createCrudApi } from '@/core/components/Generic';
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from '../models';

const baseApi = createCrudApi<
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand
>({
  moduleName: 'epm',
  resourcePath: 'Category',
  apiPrefix: '/api/epm',
});

/**
 * CategoryApi = CrudApi پایه + متدهای خاص Category.
 * در آینده هر متدی که خارج از CRUD عمومی نیاز بود، اینجا اضافه می‌شود.
 */
export const CategoryApi = {
  ...baseApi,

  // مثال برای آینده:
  // getTree: async () => { ... },
  // reorder: async (ids: string[]) => { ... },
};