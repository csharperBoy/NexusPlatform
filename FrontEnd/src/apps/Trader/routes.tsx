// src/apps/Trader/routes.tsx
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  type RouteObject,
} from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";

import {
  AuthProvider,
  ProtectedRoute,
  identityPublicRoutes,
  identityPanelRoutes,
} from "@/modules/Identity";
import { authorizationPanelRoutes } from "@/modules/Authorization";
import { DashboardProvider, MainLayout } from "@/modules/DashboardCore";
import { MenuProvider } from "@/core/context/MenuContext";
import { ModuleProvider } from "@/core/context/ModuleContext";
import { UIProvider } from "@/core/context/UIProvider";
import { RequireModuleActive } from "@/core/components/RequireModuleActive";
import { IdentityModuleRegistration } from "@/modules/Identity/IdentityModuleRegistration";
import { AuthorizationModuleRegistration } from "@/modules/Authorization/AuthorizationModuleRegistration";
import { TraderModuleRegistration, TraderShotgunRoutes } from "@/modules/Trader";

import { queryClient } from "./queryClient";
import LoginPage from "./Pages/LoginPage";
import DashboardPage from "./Pages/DashboardPage";

/**
 * Root layout: Providerها + ثبت ماژول‌ها + Outlet.
 * QueryClientProvider بیرونی‌ترین است (مثل main.tsx قبلی).
 */
function RootLayout({ modules }: { modules: Set<string> }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <UIProvider initialTheme="Light" initialStyle="Flat">
          <DashboardProvider>
            <ModuleProvider initialModules={modules}>
              <RequireModuleActive moduleName="Identity">
                <IdentityModuleRegistration />
              </RequireModuleActive>
              <RequireModuleActive moduleName="Authorization">
                <AuthorizationModuleRegistration />
              </RequireModuleActive>
              <RequireModuleActive moduleName="Trader">
                <TraderModuleRegistration />
              </RequireModuleActive>

              <Outlet />
            </ModuleProvider>
          </DashboardProvider>
        </UIProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

/**
 * Protected layout: Menu + Auth + MainLayout + Outlet.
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

export function buildRouter(modules: Set<string>) {
  const isOn = (name: string) => modules.has(name);

  const appChildren: RouteObject[] = [
    { path: "/login", element: <LoginPage /> },

    ...(isOn("Identity")
      ? identityPublicRoutes.filter((r) => r.path !== "/login")
      : []),

    {
      element: <ProtectedLayout />,
      children: [
        { path: "/dashboard", element: <DashboardPage /> },
        ...(isOn("Identity") ? identityPanelRoutes : []),
        ...(isOn("Authorization") ? authorizationPanelRoutes : []),
        ...(isOn("Trader") ? TraderShotgunRoutes : []),
      ],
    },

    { path: "*", element: <Navigate to="/dashboard" replace /> },
  ];

  return createBrowserRouter([
    {
      element: <RootLayout modules={modules} />,
      children: appChildren,
    },
  ]);
}