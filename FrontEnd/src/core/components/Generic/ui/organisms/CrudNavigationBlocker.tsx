/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · unsaved-changes-guard
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React, { useState } from 'react';
import { useBlocker, useInRouterContext } from 'react-router-dom';
import { CrudUnsavedChangesModal } from './CrudUnsavedChangesModal';

interface CrudNavigationBlockerProps {
  /** اگر true، ناوبری را مسدود می‌کند */
  when: boolean;
  /** ذخیره‌ی تغییرات — اگر تعریف نشود، گزینه‌ی «ذخیره و خروج» نمایش داده نمی‌شود */
  onSave?: () => Promise<void> | void;
}

/**
 * ناوبری داخلی (React Router) را در حالت hasChanges مسدود می‌کند.
 * - اگر داخل <RouterProvider> نباشد، بی‌اثر است (safe).
 * - برای بستن/رفرش مرورگر، به useUnsavedChangesGuard نیاز است.
 */
export function CrudNavigationBlocker({ when, onSave }: CrudNavigationBlockerProps) {
  const inRouter = useInRouterContext();
  if (!inRouter) return null;
  return <NavigationBlockerInner when={when} onSave={onSave} />;
}

function NavigationBlockerInner({ when, onSave }: CrudNavigationBlockerProps) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      when && currentLocation.pathname !== nextLocation.pathname,
  );
  const [isSaving, setIsSaving] = useState(false);

  if (blocker.state !== 'blocked') return null;

  const handleCancel = () => blocker.reset();

  const handleDiscard = () => blocker.proceed();

  const handleSave = async () => {
    if (!onSave) {
      blocker.proceed();
      return;
    }
    setIsSaving(true);
    try {
      await onSave();
      blocker.proceed();
    } catch {
      // خطا در ذخیره → در صفحه می‌مانیم
      setIsSaving(false);
    }
  };

  return (
    <CrudUnsavedChangesModal
      isSaving={isSaving}
      onSave={onSave ? handleSave : handleDiscard}
      onDiscard={handleDiscard}
      onCancel={handleCancel}
    />
  );
}