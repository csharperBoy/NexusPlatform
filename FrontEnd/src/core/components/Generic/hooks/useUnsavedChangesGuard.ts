/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · unsaved-changes-guard
 * LAYER    · hooks
 * ────────────────────────────────────────────────────────────
 */
import { useEffect } from 'react';

export interface UseUnsavedChangesGuardOptions {
  hasChanges: boolean;
  enabled?: boolean;
}

/**
 * فقط beforeunload را مدیریت می‌کند (بستن/رفرش مرورگر).
 * برای ناوبری داخلی از <CrudNavigationBlocker /> استفاده کن.
 *
 * توجه: متن beforeunload قابل سفارشی‌سازی نیست — استاندارد مرورگر.
 */
export function useUnsavedChangesGuard({
  hasChanges,
  enabled = true,
}: UseUnsavedChangesGuardOptions): void {
  useEffect(() => {
    if (!enabled || !hasChanges) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [enabled, hasChanges]);
}