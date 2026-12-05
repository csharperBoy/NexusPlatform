import { useMemo } from "react";
import { createCrudApi } from "@/core/components/Generic";
import type {
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand,
} from "../models";

export const indicatorCrudApi = createCrudApi<
  IndicatorDto,
  CreateIndicatorCommand,
  UpdateIndicatorCommand
>({
  moduleName: "epm",
  resourcePath: "Indicator",
  apiPrefix: "/api/epm",
});

export function useIndicatorManagement() {
  const storeConfig = useMemo(
    () => ({
      api: indicatorCrudApi,

      mapToCreate: (e: IndicatorDto): CreateIndicatorCommand => ({
        title: String(e.title ?? ""),
        code: String(e.code ?? ""),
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

      mapToUpdate: (e: IndicatorDto): UpdateIndicatorCommand => ({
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

      initialPagination: {
        pageIndex: 0,
        pageSize: 20,
        totalCount: 0,
        mode: "client" as const,
      },
    }),
    [],
  );

  return { indicatorCrudApi, storeConfig };
}