// src/core/context/ModuleContext.tsx
import React, { createContext, useContext, useEffect, useState } from "react";
import { settingApi } from "@/core/api/settingApi";

export interface ModuleContextValue {
  activeModules: Set<string>;
  loading: boolean;
}

const ModuleContext = createContext<ModuleContextValue | undefined>(undefined);

interface ModuleProviderProps {
  children: React.ReactNode;
  /** اگر از قبل بارگذاری شده (مثلاً در main.tsx)، اینجا بده تا دوباره fetch نشود */
  initialModules?: Set<string>;
}

export const ModuleProvider: React.FC<ModuleProviderProps> = ({
  children,
  initialModules,
}) => {
  const [activeModules, setActiveModules] = useState<Set<string>>(
    () => initialModules ?? new Set(),
  );
  const [loading, setLoading] = useState<boolean>(!initialModules);

  useEffect(() => {
    if (initialModules) return; // preloaded — دیگر fetch نکن

    let isMounted = true;
    const fetchModules = async () => {
      try {
        const modules = await settingApi.GetActiveModules();
        if (!isMounted) return;
        setActiveModules(new Set(modules.map((m) => m.name)));
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchModules();
    return () => {
      isMounted = false;
    };
  }, [initialModules]);

  return (
    <ModuleContext.Provider value={{ activeModules, loading }}>
      {children}
    </ModuleContext.Provider>
  );
};

export const useActiveModules = (): ModuleContextValue => {
  const ctx = useContext(ModuleContext);
  if (!ctx) {
    throw new Error(
      "useActiveModules must be used inside a ModuleProvider component",
    );
  }
  return ctx;
};