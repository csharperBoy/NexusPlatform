// src/apps/Trader/queryClient.ts
import { QueryClient } from "@tanstack/react-query";

/** singleton — یک‌بار ساخته می‌شود، در طول عمر اپ زنده است */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});