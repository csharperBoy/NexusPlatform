//src/modules/Epm/routes.tsx
import type { RouteObject } from "react-router-dom";
import {   CategoriesManagementPage} from "./pages";
import { IndicatorsManagementPage } from "./pages/Indicator/IndicatorsManagementPage";
import { IndicatorValuesManagementPage } from "./pages/IndicatorValue/IndicatorValuesManagementPage";
export const EpmRoutes: RouteObject[] = [
  { path: "epm/category",   element: <CategoriesManagementPage /> },
  { path: "epm/indicator",   element: <IndicatorsManagementPage /> },
  { path: "epm/indicatorvalue", element: <IndicatorValuesManagementPage /> },
];

export const EpmPanelRoutes: RouteObject[] = [
  ...EpmRoutes,
];