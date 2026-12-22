//src/modules/Epm/routes.tsx
import type { RouteObject } from "react-router-dom";
import {   CategoriesManagementPage} from "./pages";
import { IndicatorsManagementPage } from "./pages/Indicator/IndicatorsManagementPage";
import { IndicatorValuesManagementPage } from "./pages/IndicatorValue/IndicatorValuesManagementPage";
import { IndicatorValuePermissionsManagementPage } from "./pages/IndicatorValuePermission/IndicatorValuePermissionsManagementPage";
import { AccessInquiryPage } from "./pages/AccessInquiry/AccessInquiryPage";
export const EpmRoutes: RouteObject[] = [
  { path: "epm/category",   element: <CategoriesManagementPage /> },
  { path: "epm/indicator",   element: <IndicatorsManagementPage /> },
  { path: "epm/indicatorvalue", element: <IndicatorValuesManagementPage /> },
  
  { path: "epm/permission/indicatorvaluepermission", element: <IndicatorValuePermissionsManagementPage /> },
  
  { path: "epm/permission/accessinquiry", element: <AccessInquiryPage /> },
];

export const EpmPanelRoutes: RouteObject[] = [
  ...EpmRoutes,
];