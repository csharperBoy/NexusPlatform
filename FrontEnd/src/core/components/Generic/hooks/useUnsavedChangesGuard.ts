/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · unsaved-changes-guard
 * LAYER    · hooks
 * ────────────────────────────────────────────────────────────
 */
import { useCallback, useEffect } from 'react';

export interface UseUnsavedChangesGuardOptions {
  hasChanges: boolean;
  onSave?: () => Promise<void>;
  enabled?: boolean;
  /** پیش‌فرض: 'تغییرات ذخیره‌نشده دارید. آیا می‌خواهید ذخیره کرده و خارج شوید؟' */
  message?: string;
}

export interface UseUnsavedChangesGuardResult {
  /**
   * قبل از ناوبری فراخوانی کن. اگر true برگرداند، مجاز به ناوبری.
   * - اگر hasChanges === false → فوراً true
   * - اگر کاربر confirm کند → save (await) → true
   * - اگر کاربر لغو کند → false
   */
  confirmAndSave: () => Promise<boolean>;
}

export function useUnsavedChangesGuard({
  hasChanges,
  onSave,
  enabled = true,
  message = 'تغییرات ذخیره‌نشده دارید. آیا می‌خواهید ذخیره کرده و خارج شوید؟',
}: UseUnsavedChangesGuardOptions): UseUnsavedChangesGuardResult {
  // ─── ۱. مرورگر: beforeunload ───
  useEffect(() => {
    if (!enabled || !hasChanges) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [enabled, hasChanges]);

  // ─── ۲. برای ناوبری داخلی (router) ───
  const confirmAndSave = useCallback(async (): Promise<boolean> => {
    if (!hasChanges) return true;
    const shouldSave = window.confirm(message);
    if (!shouldSave) return false;
    if (onSave) {
      try {
        await onSave();
      } catch {
        return false;
      }
    }
    return true;
  }, [hasChanges, onSave, message]);

  return { confirmAndSave };
}