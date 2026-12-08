/**
 * ────────────────────────────────────────────────────────────
 * FEATURES · bulk-delete
 * LAYER    · ui/organisms
 * ────────────────────────────────────────────────────────────
 */
import React from 'react';

interface CrudBulkDeleteModalProps {
  open: boolean;
  count: number;
  isDeleting: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function CrudBulkDeleteModal({
  open,
  count,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: CrudBulkDeleteModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isDeleting) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl dark:bg-gray-800 overflow-hidden">
        <div className="p-6 text-center">
          <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto flex items-center justify-center mb-4">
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
            تأیید حذف گروهی
          </h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
            آیا از حذف{' '}
            <span className="font-semibold text-gray-900 dark:text-white">{count}</span>{' '}
            ردیف انتخاب‌شده اطمینان دارید؟
          </p>
          {error && (
            <div className="mb-4 p-2.5 bg-red-50 border border-red-200 rounded-lg text-red-800 text-xs">
              {error}
            </div>
          )}
          <p className="text-xs text-gray-400">این عملیات قابل بازگشت نیست.</p>
        </div>
        <div className="px-5 py-3 bg-gray-50 border-t flex gap-3 dark:bg-gray-900 dark:border-gray-700">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="w-full py-2 border border-gray-300 rounded-lg text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm disabled:opacity-50"
          >
            {isDeleting ? 'در حال حذف...' : `${count} ردیف حذف شود`}
          </button>
        </div>
      </div>
    </div>
  );
}