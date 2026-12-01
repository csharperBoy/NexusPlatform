//src/modules/EPM/hooks/useIndicatorManagement.ts
import { useMemo } from "react";
import { IndicatorApi } from "../api";
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
  GetIndicatorListQuery,
  GetIndicatorSelectionListQuery,
} from "../models";
import type {
  GenericCrudApi,
  UseGenericCrudOptions,
} from "@/core/components/crud";

export const IndicatorCrudApi: GenericCrudApi<
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand
> = {
  getList: (options) =>
    IndicatorApi.GetList((options ?? {}) as GetIndicatorListQuery),
  getSelectionList: (options) =>
    IndicatorApi.GetSelectionList(
      (options ?? {}) as GetIndicatorSelectionListQuery
    ),
  create: (cmd) => IndicatorApi.create(cmd),
  batchUpdate: (cmds) => IndicatorApi.batchUpdate(cmds),
  delete: (id) => IndicatorApi.delete({ id }),
};

// ─── گزینه‌های CRUD منهای columns (چون columns از صفحه تزریق می‌شود) ───
export type IndicatorCrudOptions = Omit<
  UseGenericCrudOptions<
    IndicatorDto,
    CreateIndicatorCommand,
    UpdateIndicatorCommand
  >,
  "columns"
>;

export function useIndicatorManagement() {
  const Options = useMemo<IndicatorCrudOptions>(
    () => ({
      api: IndicatorCrudApi,
      apiOptions: { offlineStrategy: "queueOffline" },

      // 👇 همه فیلدهای قابل ویرایش باید مپ شوند
      mapToUpdateCommand: (e): UpdateIndicatorCommand => ({
        id: e.id,
        title: e.title ?? null,
        code: e.code ?? null,
        type: e.type,
        manuality: e.manuality,
        desirability: e.desirability,
        isCurrent: e.isCurrent,
        measure: e.measure,
        period: e.period,
        effectiveFrom: e.effectiveFrom ?? null,
        effectiveTo: e.effectiveTo ?? null,
        formula: e.formula ?? null,
        lkpForm: e.lkpForm ?? null,                
        description: e.description ?? null,
      }),

      // 👇 code و orderNum اجباری‌اند → حتماً پر شوند
      mapToCreateCommand: (form): CreateIndicatorCommand => ({
        title: String(form.title ?? ""),
        code: String(form.code ?? ""),
        desirability: form.desirability,
        isCurrent: form.isCurrent,
        manuality: form.manuality,
        measure: form.measure,
        period: form.period,
        type: form.type,
        effectiveFrom: form.effectiveFrom ?? null,
        effectiveTo: form.effectiveTo ?? null,
        formula: form.formula ?? null,
        lkpForm: form.lkpForm ?? null,        
        description: form.description ?? null,
      }),

      getDisplayTitle: (c: IndicatorDto) => c.title || `دسته‌بندی #${c.id}`,
      excelMatchKey: "code",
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
      pageFeatures: {  },
    }),
    []
  );

  return { IndicatorCrudApi, Options };
}