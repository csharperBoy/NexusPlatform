// src/apps/AKSteel/Website/PhoneBook/routes.tsx
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  type RouteObject,
} from "react-router-dom";

import { ContactPublicRoutes } from "@/modules/Contact";
import { ModuleProvider } from "@/core/context/ModuleContext";
import { UIProvider } from "@/core/context/UIProvider";

/**
 * Root layout: فقط Providerهای مورد نیاز اپ PhoneBook (بدون Auth/Layout).
 */
function RootLayout({ modules }: { modules: Set<string> }) {
  return (
    <UIProvider initialTheme="Light" initialStyle="Flat">
      <ModuleProvider initialModules={modules}>
        <Outlet />
      </ModuleProvider>
    </UIProvider>
  );
}


function ModuleNotAvailable() {
  return (
    <div className="flex h-screen items-center justify-center text-gray-600">
      این ماژول غیرفعال است.
    </div>
  );
}
/**
 * ساخت router بر اساس ماژول‌های فعال.
 * فعلاً ContactPublicRoutes بی‌قید رجیستر می‌شوند تا رفتار فعلی حفظ شود.
 */
export function buildRouter(modules: Set<string>) {
  const contactOn = modules.has("Contact");

  const appChildren: RouteObject[] = contactOn
    ? [
        ...ContactPublicRoutes,
        { path: "*", element: <Navigate to="/" replace /> },
      ]
    : [
        // نه ریدایرکت، نه fallback به "/" → فقط پیام
        { path: "*", element: <ModuleNotAvailable /> },
      ];

  return createBrowserRouter([
    { element: <RootLayout modules={modules} />, children: appChildren },
  ]);
}