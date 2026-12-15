// src/modules/EPM/api/indicatorCategoryApi.ts
import { createAssociationApi } from "@/core/components/Generic/api";

export const IndicatorCategoryApi = createAssociationApi({
  moduleName: 'epm',
  resourcePath: 'IndicatorCategory',
  apiPrefix: '/api/epm',
});