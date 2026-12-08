// src/apps/AKSteel/Admin/routes.tsx
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  type RouteObject,
} from "react-router-dom";

import {
  AuthProvider,
  ProtectedRoute,
  identityPublicRoutes,
  identityPanelRoutes,
} from "@/modules/Identity";
import { authorizationPanelRoutes } from "@/modules/Authorization";
import { hrPanelRoutes } from "@/modules/HR";
import { ContactPanelRoutes } from "@/modules/Contact";
import { EpmPanelRoutes } from "@/modules/EPM/routes";

import { DashboardProvider, MainLayout } from "@/modules/DashboardCore";
import { MenuProvider } from "@/core/context/MenuContext";
import { ModuleProvider } from "@/core/context/ModuleContext";
import { UIProvider } from "@/core/context/UIProvider";
import { RequireModuleActive } from "@/core/components/RequireModuleActive";

import { IdentityModuleRegistration } from "@/modules/Identity/IdentityModuleRegistration";
import { AuthorizationModuleRegistration } from "@/modules/Authorization/AuthorizationModuleRegistration";
import { HRModuleRegistration } from "@/modules/HR/HrModuleRegistration";

import DashboardPage from "./Pages/DashboardPage";
import LoginPage from "./Pages/LoginPage";

/**
 * Root layout: تمام Providerها + ثبت ماژول‌ها (side-effects)
 */
function RootLayout({ modules }: { modules: Set<string> }) {
  return (
    <AuthProvider>
      <UIProvider initialTheme="Light" initialStyle="Flat">
        <DashboardProvider>
          <ModuleProvider initialModules={modules}>
            {/* ثبت ماژول‌ها فقط اگر فعال باشند */}
            <RequireModuleActive moduleName="Identity">
              <IdentityModuleRegistration />
            </RequireModuleActive>
            <RequireModuleActive moduleName="Authorization">
              <AuthorizationModuleRegistration />
            </RequireModuleActive>
            <RequireModuleActive moduleName="HR">
              <HRModuleRegistration />
            </RequireModuleActive>

            <Outlet />
          </ModuleProvider>
        </DashboardProvider>
      </UIProvider>
    </AuthProvider>
  );
}

/**
 * Protected layout: Menu + Auth + Sidebar/Header + محتوای صفحه
 */
function ProtectedLayout() {
  return (
    <MenuProvider>
      <ProtectedRoute>
        <MainLayout>
          <Outlet />
        </MainLayout>
      </ProtectedRoute>
    </MenuProvider>
  );
}

/**
 * ساخت router بر اساس ماژول‌های فعال.
 * این تابع یک‌بار در main.tsx صدا زده می‌شود (بعد از await loadActiveModules).
 */
export function buildRouter(modules: Set<string>) {
  const isOn = (name: string) => modules.has(name);

  const appChildren: RouteObject[] = [
    // Login اختصاصی
    { path: "/login", element: <LoginPage /> },

    // مسیرهای عمومی Identity (به‌جز login)
    ...(isOn("Identity")
      ? identityPublicRoutes.filter((r) => r.path !== "/login")
      : []),

    // مسیرهای محافظت‌شده با Layout
    {
      element: <ProtectedLayout />,
      children: [
        { path: "/dashboard", element: <DashboardPage /> },
        ...(isOn("Identity") ? identityPanelRoutes : []),
        ...(isOn("Authorization") ? authorizationPanelRoutes : []),
        ...(isOn("HR") ? hrPanelRoutes : []),
        ...(isOn("Contact") ? ContactPanelRoutes : []),
        ...(isOn("Epm") ? EpmPanelRoutes : []),
      ],
    },

    // Fallback
    { path: "*", element: <Navigate to="/dashboard" replace /> },
  ];

  return createBrowserRouter([
    {
      element: <RootLayout modules={modules} />,
      children: appChildren,
    },
  ]);
}