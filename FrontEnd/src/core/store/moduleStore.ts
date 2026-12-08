// src/core/store/moduleStore.ts
import { settingApi } from "@/core/api/settingApi";

let activeModules: Set<string> | null = null;
let loadingPromise: Promise<Set<string>> | null = null;

/** خواندن سنکرون (اگر بارگذاری شده باشد)، وگرنه null */
export function getActiveModulesSync(): Set<string> | null {
  return activeModules;
}

/**
 * بارگذاری activeModules از API — deduplicated.
 * فراخوانی‌های بعدی همان Promise را برمی‌گردانند.
 */
export function loadActiveModules(): Promise<Set<string>> {
  if (activeModules) return Promise.resolve(activeModules);
  if (loadingPromise) return loadingPromise;

  loadingPromise = settingApi
    .GetActiveModules()
    .then((mods) => {
      const set = new Set(mods.map((m) => m.name));
      activeModules = set;
      return set;
    })
    .catch((err) => {
      loadingPromise = null; // retry ممکن شود
      throw err;
    });

  return loadingPromise;
}

/** فقط برای تست‌ها */
export function __resetModuleStore() {
  activeModules = null;
  loadingPromise = null;
}