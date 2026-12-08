/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · unsaved-changes-guard
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';

interface CrudUnsavedChangesModalProps {
  isSaving: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export function CrudUnsavedChangesModal({
  isSaving,
  onSave,
  onDiscard,
  onCancel,
}: CrudUnsavedChangesModalProps) {
  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl dark:bg-gray-800 overflow-hidden">
        <div className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-600 mx-auto flex items-center justify-center mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-2">
            تغییرات ذخیره‌نشده
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            شما تغییرات ذخیره‌نشده دارید. آیا می‌خواهید قبل از خروج ذخیره کنید؟
          </p>
        </div>
        <div className="px-5 py-3.5 bg-gray-50 border-t flex flex-wrap gap-2 dark:bg-gray-900 dark:border-gray-700">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="flex-1 min-w-[100px] py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            ماندن
          </button>
          <button
            type="button"
            onClick={onDiscard}
            disabled={isSaving}
            className="flex-1 min-w-[120px] py-2 border border-red-300 bg-red-50 text-red-700 rounded-lg text-sm hover:bg-red-100 disabled:opacity-50 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300"
          >
            خروج بدون ذخیره
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            className="flex-1 min-w-[120px] py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50"
          >
            {isSaving ? 'در حال ذخیره...' : 'ذخیره و خروج'}
          </button>
        </div>
      </div>
    </div>
  );
}