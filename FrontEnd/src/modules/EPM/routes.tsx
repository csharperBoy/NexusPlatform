//src/modules/Epm/routes.tsx
import type { RouteObject } from "react-router-dom";
import {   CategoriesManagementPage} from "./pages";
import { EpmTestPage } from "./pages/testPage";
import { IndicatorsManagementPage } from "./pages/Indicator/IndicatorsManagementPage";
export const EpmRoutes: RouteObject[] = [
  { path: "epm/category",   element: <CategoriesManagementPage /> },
  { path: "epm/indicator",   element: <IndicatorsManagementPage /> },
  { path: "epm/test",   element: <EpmTestPage /> },
];

export const EpmPanelRoutes: RouteObject[] = [
  ...EpmRoutes,
];