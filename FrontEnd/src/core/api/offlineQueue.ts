// src/core/api/offlineQueue.ts
import { storageAdapter } from "@/core/storage/storageAdapter";
import getAPI from "./axiosClient";

export interface QueuedMutation {
  id: string;
  moduleName: string;
  url: string;
  method: "POST" | "PUT" | "DELETE";
  data?: any;
  timestamp: number;
}

const QUEUE_STORAGE_KEY = "offline_mutation_queue";

/** resolve کردن tempId ها در payload با استفاده از map */
function resolveTempIdsInPayload(data: any, map: Map<string, string>): any {
  if (data == null || typeof data !== 'object') return data;
  if (Array.isArray(data)) return data.map((d) => resolveTempIdsInPayload(d, map));

  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === 'string' && map.has(v)) {
      out[k] = map.get(v);
    } else {
      out[k] = resolveTempIdsInPayload(v, map);
    }
  }
  return out;
}

/** استخراج mapping از response پس از ارسال */
function extractTempIdMapping(requestData: any, responseData: any, map: Map<string, string>) {
  if (requestData?.clientTempId) {
    const realId = typeof responseData === 'string' ? responseData : responseData?.id;
    if (realId) map.set(requestData.clientTempId, String(realId));
  }
  // batch create: response = { itemResults: { tempId: realId } }
  const batchMap = responseData?.itemResults ?? responseData?.ItemResults;
  if (batchMap && typeof batchMap === 'object') {
    Object.entries(batchMap).forEach(([k, v]) => {
      if (typeof v === 'string') map.set(k, v);
    });
  }
}


export const offlineQueue = {
  // دریافت صف کامندهای ذخیره شده
  getQueue: async (): Promise<QueuedMutation[]> => {
    const raw = await storageAdapter.getItem(QUEUE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  },

  // افزودن کامند جدید به صف
  enqueue: async (mutation: Omit<QueuedMutation, "id" | "timestamp">) => {
    const queue = await offlineQueue.getQueue();
    const newItem: QueuedMutation = {
      ...mutation,
      id: `mut_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      timestamp: Date.now(),
    };
    queue.push(newItem);
    await storageAdapter.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    console.warn(`[Offline Queue] کامند ذخیره شد: ${mutation.method} ${mutation.url}`);
    return newItem;
  },

  // اجرای کامندهای معوقه پس از وصل شدن اینترنت
  
  processQueue: async () => {
    const queue = await offlineQueue.getQueue();
    if (queue.length === 0) return;

    console.log(`[Offline Queue] در حال همگام‌سازی ${queue.length} کامند معوقه...`);

    const tempIdMap = new Map<string, string>();
    const remainingQueue: QueuedMutation[] = [];

    for (const item of queue) {
      try {
        const api = getAPI(item.moduleName);
        const resolvedData = resolveTempIdsInPayload(item.data, tempIdMap);

        const response = await api.request({
          url: item.url,
          method: item.method,
          data: resolvedData,
          withCredentials: true,
        });

        extractTempIdMapping(item.data, response.data, tempIdMap);
        console.log(`[Offline Queue] کامند با موفقیت ارسال شد: ${item.url}`);
      } catch (error) {
        console.error(`[Offline Queue] خطا در ارسال کامند معوقه: ${item.url}`, error);
        if (!(error as any)?.response) remainingQueue.push(item);
      }
    }

    await storageAdapter.setItem(QUEUE_STORAGE_KEY, JSON.stringify(remainingQueue));
  },
};

// گوش به زنگ بودن برای وصل شدن مجدد اینترنت
window.addEventListener("online", () => {
  offlineQueue.processQueue();
});