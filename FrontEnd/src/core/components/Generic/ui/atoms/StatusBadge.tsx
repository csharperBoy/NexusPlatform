import React from 'react';

type StatusVariant = 'new' | 'modified' | 'none';

interface StatusBadgeProps {
  variant: StatusVariant;
}

export function StatusBadge({ variant }: StatusBadgeProps) {
  if (variant === 'new') {
    return (
      <span className="inline-block text-[10px] bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
        جدید
      </span>
    );
  }
  if (variant === 'modified') {
    return (
      <span className="inline-block text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded-full">
        تغییر یافته
      </span>
    );
  }
  return <span className="text-gray-300 text-xs">-</span>;
}