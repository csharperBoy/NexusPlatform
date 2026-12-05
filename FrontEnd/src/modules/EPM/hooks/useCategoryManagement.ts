import { useMemo } from "react";
import { createCrudApi } from "@/core/components/Generic";
import type {
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand,
} from "../models";

/**
 * API factory برای Category.
 * در سطح ماژول ساخته می‌شود (singleton) — همه‌ی صفحه‌ها از همین استفاده می‌کنند.
 */
export const categoryCrudApi = createCrudApi<
  CategoryDto,
  CreateCategoryCommand,
  UpdateCategoryCommand
>({
  moduleName: "epm",
  resourcePath: "Category",
  apiPrefix: "/api/epm",
});

export function useCategoryManagement() {
  const storeConfig = useMemo(
    () => ({
      api: categoryCrudApi,

      mapToCreate: (e: CategoryDto): CreateCategoryCommand => ({
        title: String(e.title ?? ""),
        code: String(e.code ?? ""),
        orderNum: Number(e.orderNum ?? 0),
        parentId: e.parentId ?? null,
        description: e.description ?? null,
      }),

      mapToUpdate: (e: CategoryDto): UpdateCategoryCommand => ({
        id: e.id,
        title: e.title ?? null,
        code: e.code ?? null,
        orderNum: e.orderNum ?? null,
        parentId: e.parentId ?? null,
        description: e.description ?? null,
      }),
    }),
    [],
  );

  return { categoryCrudApi, storeConfig };
}