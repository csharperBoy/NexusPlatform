import React from 'react';

interface RootDropZoneProps {
  active: boolean;
  visible: boolean;
  onDragOver: (e: React.DragEvent) => void;
  onDragLeave: () => void;
  onDrop: (e: React.DragEvent) => void;
}

export function RootDropZone({
  active,
  visible,
  onDragOver,
  onDragLeave,
  onDrop,
}: RootDropZoneProps) {
  if (!visible) return null;

  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`mb-2 h-[34px] px-3 border border-dashed rounded-lg text-center text-xs flex items-center justify-center transition-all ${
        active
          ? 'border-blue-500 bg-blue-100/95 text-blue-800 font-bold'
          : 'border-gray-300 bg-white/95 text-gray-600 hover:border-gray-400'
      }`}
    >
      📌 جهت انتقال موارد انتخاب‌شده به بالاترین سطح، اینجا رها کنید.
    </div>
  );
}