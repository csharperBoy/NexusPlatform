import React from 'react';
import { GenericCrudPage, createCrudApi, type ColumnDef } from '@/core/components/Generic';
import type { BaseEntity } from '@/core/components/Generic';

interface Category extends BaseEntity {
  code: string;
  title: string;
  orderNum: number | null;
  active: boolean;
}

interface CreateCategoryCmd {
  code: string;
  title: string;
  orderNum: number | null;
  active: boolean;
  clientTempId?: string;
}

const api = createCrudApi<Category, CreateCategoryCmd, Category>({
  moduleName: 'EPM',
  resourcePath: 'Category',
});

const columns: ColumnDef<Category>[] = [
  { key: 'code', label: 'کد', required: true, minWidth: 120 },
  { key: 'title', label: 'عنوان', required: true, minWidth: 220 },
  {
    key: 'orderNum',
    label: 'ترتیب',
    type: 'number',
    valueType: 'number',
    minWidth: 100,
  },
  {
    key: 'active',
    label: 'فعال',
    type: 'boolean',
    valueType: 'boolean',
    minWidth: 80,
  },
];

export const CrudTestPage: React.FC = () => {
  return (
    <GenericCrudPage<Category, CreateCategoryCmd, Category>
      title="مدیریت دسته‌بندی‌ها"
      columns={columns}
      storeConfig={{
        api,
        columns,
        initialPagination: { pageIndex: 0, pageSize: 10, totalCount: 0, mode: 'client' },
      }}
    />
  );
};