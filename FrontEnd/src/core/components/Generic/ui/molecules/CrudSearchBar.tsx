import React from 'react';

interface CrudSearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export function CrudSearchBar({
  value,
  onChange,
  placeholder = 'جستجوی کلی...',
}: CrudSearchBarProps) {
  return (
    <div className="max-w-md">
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-blue-500 outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
      />
    </div>
  );
}