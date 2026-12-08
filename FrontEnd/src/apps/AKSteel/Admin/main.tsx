// src/apps/AKSteel/Admin/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import "@/index.css";
import { buildRouter } from "./routes";
import { loadActiveModules } from "@/core/store/moduleStore";

function BootstrapLoading() {
  return (
    <div className="flex h-screen items-center justify-center text-gray-600">
      در حال بارگذاری تنظیمات…
    </div>
  );
}

function BootstrapError({ message }: { message: string }) {
  return (
    <div className="flex h-screen items-center justify-center text-red-600">
      {message}
    </div>
  );
}

const container = document.getElementById("root")!;
const root = ReactDOM.createRoot(container);

// ۱) صفحه‌ی لودینگ فوری
root.render(
  <React.StrictMode>
    <BootstrapLoading />
  </React.StrictMode>,
);

// ۲) بارگذاری ماژول‌ها، سپس ساخت router
loadActiveModules()
  .then((modules) => {
    const router = buildRouter(modules);
    root.render(
      <React.StrictMode>
        <RouterProvider router={router} />
      </React.StrictMode>,
    );
  })
  .catch((err) => {
    console.error("Failed to load active modules:", err);
    root.render(
      <React.StrictMode>
        <BootstrapError message="خطا در بارگذاری تنظیمات ماژول‌ها" />
      </React.StrictMode>,
    );
  });