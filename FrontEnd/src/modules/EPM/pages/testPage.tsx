import React from 'react';
import {
  GenericCrudPage,
  GenericTreeCrudPage,
  createCrudApi,
  type ColumnDef,
} from '@/core/components/Generic';
import type { BaseEntity, HierarchicalEntity } from '@/core/components/Generic';

// ─── Entity ────────────────────────────────────────────
interface Category extends HierarchicalEntity {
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
  parentId?: string | null;
  clientTempId?: string;
}

type UpdateCategoryCmd = Category;

// ─── API ───────────────────────────────────────────────
const api = createCrudApi<Category, CreateCategoryCmd, UpdateCategoryCmd>({
  moduleName: 'EPM',
  resourcePath: 'Category',
});

// ─── Columns ───────────────────────────────────────────
const flatColumns: ColumnDef<Category>[] = [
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

const treeColumns: ColumnDef<Category>[] = flatColumns;

// ─── Test Page ─────────────────────────────────────────
type Variant = 'flat' | 'tree';

export const EpmTestPage: React.FC = () => {
  const [variant, setVariant] = React.useState<Variant>('flat');

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-4xl mx-auto pt-6">
        <div className="flex items-center gap-2 mb-4">
          <button
            type="button"
            onClick={() => setVariant('flat')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              variant === 'flat'
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            فلت
          </button>
          <button
            type="button"
            onClick={() => setVariant('tree')}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              variant === 'tree'
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            درختی
          </button>
        </div>
      </div>

      {variant === 'flat' ? (
        <GenericCrudPage<Category, CreateCategoryCmd, UpdateCategoryCmd>
          title="مدیریت دسته‌بندی‌ها (فلت)"
          columns={flatColumns}
          storeConfig={{
            api,
            columns: flatColumns,
            initialPagination: {
              pageIndex: 0,
              pageSize: 10,
              totalCount: 0,
              mode: 'client',
            },
          }}
        />
      ) : (
        <GenericTreeCrudPage<Category, CreateCategoryCmd, UpdateCategoryCmd>
          title="مدیریت دسته‌بندی‌ها (درختی)"
          columns={treeColumns}
          storeConfig={{
            api,
            columns: treeColumns,
            maxDepth: 5,
          }}
        />
      )}
    </div>
  );
};

export default EpmTestPage;