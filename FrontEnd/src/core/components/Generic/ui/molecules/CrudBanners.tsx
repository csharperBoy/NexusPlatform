import React from 'react';

interface CrudBannersProps {
  error?: string | null;
  success?: string | null;
  onCloseError?: () => void;
  onCloseSuccess?: () => void;
}

export function CrudBanners({ error, success }: CrudBannersProps) {
  if (!error && !success) return null;

  return (
    <>
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:border-red-800 dark:text-red-400">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-700 dark:bg-green-900/30 dark:border-green-800 dark:text-green-400">
          {success}
        </div>
      )}
    </>
  );
}