import React from 'react';
import DatePicker from 'react-multi-date-picker';
import DateObject from 'react-date-object';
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

export function PersianDatePicker({
  value,
  onChange,
  placeholder = 'انتخاب تاریخ',
  disabled,
  className,
}: PersianDatePickerProps) {
  // ─── تبدیل ISO → DateObject شمسی ───
  // توجه: new DateObject({ date: ..., calendar: gregorian })
  //        سپس .convert(persian, persian_fa)
  //        → روی همان instance، ولی instance جدید است (چون از new ساخته شده)
  const valueDateObject = React.useMemo(() => {
    if (!value) return '';
    return new DateObject({
      date: String(value).slice(0, 10),
      calendar: gregorian,
      locale: gregorian_en,
    }).convert(persian, persian_fa);
  }, [value]);

  const handleChange = (d: DateObject | DateObject[] | null) => {
    if (!d || Array.isArray(d)) {
      onChange(null);
      return;
    }
    // ─── کپی قبل از convert تا picker's internal state خراب نشود ───
    const cloned = new DateObject(d);
    const iso = cloned.convert(gregorian, gregorian_en).format('YYYY-MM-DD');
    onChange(iso);
  };

  return (
    <DatePicker
      value={valueDateObject}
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