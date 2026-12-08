// src/core/router/bootstrap.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider, type RouterProviderProps } from "react-router-dom";
import { loadActiveModules } from "@/core/store/moduleStore";

type AppRouter = RouterProviderProps["router"];

export interface BootstrapAppOptions {
  /** سازنده‌ی router بر اساس ماژول‌های فعال */
  buildRouter: (modules: Set<string>) => AppRouter;
  /** اختیاری: اگر ماژول‌ها از قبل معلوم است، API صدا زده نمی‌شود */
  modules?: Set<string>;
  /** اختیاری: عنصر ریشه — پیش‌فرض #root */
  rootElement?: HTMLElement | null;
  /** متن لودینگ (fallback) */
  loadingText?: string;
  /** متن خطا (fallback) */
  errorText?: string;
  /** کامپوننت لودینگ سفارشی */
  renderLoading?: () => React.ReactNode;
  /** کامپوننت خطای سفارشی */
  renderError?: (error: unknown) => React.ReactNode;
}

/**
 * راه‌اندازی یک اپ React Router در Data Mode:
 *  ۱) صفحه‌ی لودینگ
 *  ۲) await loadActiveModules()
 *  ۳) buildRouter(modules)
 *  ۴) <RouterProvider router={router} />
 *
 * در صورت خطا، صفحه‌ی خطا نمایش داده می‌شود.
 * React.StrictMode به‌صورت داخلی اعمال می‌شود.
 */
export function bootstrapApp({
  buildRouter,
  modules,
  rootElement,
  loadingText = "در حال بارگذاری تنظیمات…",
  errorText = "خطا در بارگذاری تنظیمات",
  renderLoading,
  renderError,
}: BootstrapAppOptions): ReactDOM.Root {
  const target = rootElement ?? document.getElementById("root");
  if (!target) {
    throw new Error("bootstrapApp: root element not found (expected #root)");
  }

  const root = ReactDOM.createRoot(target);

  // مسیر سریع (تست / embed): ماژول‌ها از قبل معلوم‌اند
  if (modules) {
    const router = buildRouter(modules);
    root.render(
      <React.StrictMode>
        <RouterProvider router={router} />
      </React.StrictMode>
    );
    return root;
  }

  // مسیر عادی: لودینگ → await → render
  root.render(
    <React.StrictMode>
      {renderLoading ? (
        renderLoading()
      ) : (
        <div className="flex h-screen items-center justify-center text-gray-600">
          {loadingText}
        </div>
      )}
    </React.StrictMode>
  );

  loadActiveModules()
    .then((loadedModules) => {
      const router = buildRouter(loadedModules);
      root.render(
        <React.StrictMode>
          <RouterProvider router={router} />
        </React.StrictMode>
      );
    })
    .catch((err) => {
      console.error("bootstrapApp: failed to load active modules", err);
      root.render(
        <React.StrictMode>
          {renderError ? (
            renderError(err)
          ) : (
            <div className="flex h-screen items-center justify-center text-red-600">
              {errorText}
            </div>
          )}
        </React.StrictMode>
      );
    });

  return root;
}