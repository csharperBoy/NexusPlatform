import type { ReactNode } from 'react';
import type { SelectionListDto } from '../../api/entities';

export type ColumnType =
  | 'text'
  | 'number'
  | 'select'
  | 'multi-select'
  | 'taginput'
  | 'date'
  | 'boolean'
  | 'tree-select'
  | 'relation';   // ← NEW

/**
 * نحوه‌ی ذخیره‌سازی مقدار ستون در draft.
 * - "string" (پیش‌فرض) → بدون تغییر
 * - "number"           → تبدیل به Number؛ ''/null → null؛ NaN → null
 * - "boolean"          → تبدیل به Boolean
 */
export type ValueType = 'string' | 'number' | 'boolean';

export interface RelationColumnConfig {
  /** کلید selectionList برای options (و برای resolve عنوان آیتم‌های staged) */
  selectionKey: string;

  /** نام فیلد DTO که آرایه‌ی [{ id, title, code, ... }] را نگه می‌دارد */
  displayField?: string;

  /** حداکثر tag در سلول (پیش‌فرض: 3) */
  displayLimit?: number;

  /** کلید عنوان اصلی (پیش‌فرض: 'title') */
  titleKey?: string;

  /** کلید زیرعنوان در modal (پیش‌فرض: 'code') */
  subtitleKey?: string;

  /** ستون‌های جدول manager — فقط کلید و label */
  managerColumns?: Array<{ key: string; label: string }>;

  /** 'modal' (پیش‌فرض) یا 'page' — رزرو برای آینده */
  managerPresentation?: 'modal' | 'page';
}

export interface ColumnDef<T> {
  /** کلید فیلد در T، یا یک کلید مجازی (virtual column) */
  key: keyof T | string;
  label: string;

  /** نوع کنترل UI. پیش‌فرض: 'text' */
  type?: ColumnType;

  /** نوع ذخیره‌سازی. پیش‌فرض: 'string' */
  valueType?: ValueType;

  // ─── Selection ──────────────────────────
  /** گزینه‌های ثابت (مثلاً enum) که از سرور نمی‌آیند */
  staticOptions?: SelectionListDto[];
  /** کلید در selectionLists برای گرفتن لیست از سرور */
  selectionKey?: string;

  // ─── Editability ────────────────────────
  /** قابل ویرایش در جدول. پیش‌فرض: true */
  editable?: boolean;
  /** ورود به فرم افزودن:
   *  - undefined → از editable !== false پیروی می‌کند
   *  - true      → همیشه در فرم افزودن هست
   *  - false     → هرگز در فرم افزودن نیست */
  editableInAdd?: boolean;
  /** ورود به فرم ویرایش:
   *  - undefined → از editable !== false پیروی می‌کند
   *  - true      → همیشه در فرم ویرایش هست
   *  - false     → هرگز در فرم ویرایش نیست */
  editableInEdit?: boolean;
    /** مخفی کردن این ستون در جدول — فقط در مودال add/edit نمایش داده می‌شود */
  hideInTable?: boolean;

  /** متن راهنمای زیر فیلد در فرم */
  formHint?: string;
  /** placeholder اختصاصی فرم (پیش‌فرض: label) */
  formPlaceholder?: string;
  required?: boolean;

  // ─── Rendering ──────────────────────────
  dir?: 'ltr' | 'rtl';
  className?: string;
  /** رندر سفارشی (اگر editable=false یا نوع سفارشی) */
  render?: (value: any, item: T) => ReactNode;
  /** متن سفارشی برای جستجو؛ پیش‌فرض: از مقدار خام + options */
  getFilterValue?: (item: T) => string;

  // ─── Layout ─────────────────────────────
  minWidth?: number;
  noWrap?: boolean;
  /** چسبیدن به لبه‌ی visual در اسکرول افقی */
  sticky?: 'left' | 'right';
  stickyWidth?: number;

  // ─── Excel Import ───────────────────────
  /** عناوین احتمالی این ستون در اکسل (پیش‌فرض: از label استفاده می‌شود) */
  excelHeaders?: string[];
  /** تطبیق بر اساس display (پیش‌فرض: true) */
  excelMatchByDisplay?: boolean;
  /** جداکننده برای multi-select/taginput در اکسل (پیش‌فرض: /[،,;؛]/) */
  excelSeparator?: RegExp;
  
  /** قابل مرتب‌سازی؟ پیش‌فرض: true (اگر sorting فعال باشد) */
  sortable?: boolean;
  /** کلید فیلد برای sort (اگر با key فرق دارد — مثلاً virtual column) */
  sortKey?: string;

    /** دوبار کلیک روی سلول، محتوای آن را در modal بزرگ باز می‌کند (برای متن طولانی) */
  cellDoubleClickModal?: boolean;
  /** عنوان modal دوبار کلیک (پیش‌فرض: label) */
  cellDoubleClickTitle?: string;
    /** تنظیمات ستون relation */
  relationConfig?: RelationColumnConfig;
}