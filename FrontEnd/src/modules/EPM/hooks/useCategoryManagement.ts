//src/modules/EPM/hooks/useCategoryManagement.ts
import { useMemo } from "react";
import { CategoryApi } from "../api";
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
  GetCategoryListQuery,
  GetCategorySelectionListQuery,
} from "../models";
import type {
  GenericTreeCrudApi,
  TreeColumnDef,
  UseGenericTreeCrudOptions,
} from "@/core/components/treeCrud";

// ─── آداپتور: امضاها را با GenericTreeCrudApi هم‌خوان می‌کند ───
export const CategoryCrudApi: GenericTreeCrudApi<
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand
> = {
  getList: (options) =>
    CategoryApi.GetList((options ?? {}) as GetCategoryListQuery),
  getSelectionList: (options) =>
    CategoryApi.GetSelectionList(
      (options ?? {}) as GetCategorySelectionListQuery
    ),
  create: (cmd) => CategoryApi.create(cmd),
  batchUpdate: (cmds) => CategoryApi.batchUpdate(cmds),
  delete: (id) => CategoryApi.delete({ id }),
};

// ─── گزینه‌های CRUD منهای columns (چون columns از صفحه تزریق می‌شود) ───
export type CategoryCrudOptions = Omit<
  UseGenericTreeCrudOptions<
    CategoryDto,
    CreateCategoryCommand,
    UpdateCategoryCommand
  >,
  "columns"
>;

export function useCategoryManagement() {
  const Options = useMemo<CategoryCrudOptions>(
    () => ({
      api: CategoryCrudApi,
      apiOptions: { offlineStrategy: "queueOffline" },

      // 👇 همه فیلدهای قابل ویرایش باید مپ شوند
      mapToUpdateCommand: (e): UpdateCategoryCommand => ({
        id: e.id,
        title: e.title ?? null,
        code: e.code ?? null,
        orderNum: e.orderNum ?? null,
        parentId: e.parentId ?? null,
        description: e.description ?? null,
      }),

      // 👇 code و orderNum اجباری‌اند → حتماً پر شوند
      mapToCreateCommand: (form, parentId): CreateCategoryCommand => ({
        title: String(form.title ?? ""),
        code: String(form.code ?? ""),
        orderNum: Number(form.orderNum ?? 0),
        parentId: parentId ?? null,
        description: form.description ?? null,
      }),

      getDisplayTitle: (c) => c.title || `دسته‌بندی #${c.id}`,
      excelMatchKey: "code",
      excelParentHeader: "والد",   // عنوان ستونی که در اکسل والد را نگه می‌دارد
      tableFeatures: {
        enableSearch: true,
        enableColumnFilter: true,
        enableExcelImport: true,
        enableExcelExport: true,
        enableDelete: true,
        enableDragDrop: true,
        enableInlineAddChild: true,
        enableMultiSelect: true,
        enableExpandCollapseAll: true,
        enableStatusColumn: true,        
      },
      pageFeatures: { enableAddAsRoot: true  },
    }),
    []
  );

  return { CategoryCrudApi, Options };
}