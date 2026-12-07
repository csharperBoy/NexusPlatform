import React from 'react';
import DatePicker from 'react-multi-date-picker';
import type DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persian_fa from 'react-date-object/locales/persian_fa';
import gregorian from 'react-date-object/calendars/gregorian';
import gregorian_en from 'react-date-object/locales/gregorian_en';

interface PersianDatePickerProps {
  /** مقدار به صورت ISO Gregorian: YYYY-MM-DD یا null */
  value: string | null | undefined;
  onChange: (isoDate: string | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * DatePicker شمسی با خروجی ISO Gregorian.
 * - نمایش: شمسی
 * - ذخیره: میلادی (YYYY-MM-DD) — سازگار با بک‌اند
 */
export function PersianDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  disabled,
  className,
}: PersianDatePickerProps) {
  const valueDate = value ? String(value).slice(0, 10) : null;

  const handleChange = (d: DateObject | DateObject[] | null) => {
    if (!d || Array.isArray(d)) {
      onChange(null);
      return;
    }
    // تبدیل به میلادی و فرمت YYYY-MM-DD
    const iso = d.convert(gregorian, gregorian_en).format('YYYY-MM-DD');
    onChange(iso);
  };

  return (
    <DatePicker
      value={valueDate ?? ''}
      onChange={handleChange}
      calendar={persian}
      locale={persian_fa}
      format="YYYY/MM/DD"
      calendarPosition="bottom-right"
      portal
      editable={false}
      disabled={disabled}
      placeholder={placeholder}
      inputClass={`w-full rounded border border-gray-300 p-1.5 text-sm outline-none focus:border-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
        className ?? ''
      }`}
      containerClassName="w-full"
    />
  );
}