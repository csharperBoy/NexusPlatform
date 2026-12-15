// src/modules/EPM/api/categoryApi.ts
import { createCrudApi } from '@/core/components/Generic';
import { authPermissionsFetcher } from '@/core/api/authPermissions';
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from '../models';

export const CategoryApi = createCrudApi<
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand
>({
  moduleName: 'epm',
  resourcePath: 'Category',
  apiPrefix: '/api/epm',
  resourceKey: 'epm.category',
  permissionsFetcher: authPermissionsFetcher,
});