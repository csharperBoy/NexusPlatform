// src/modules/Core/helpers/enumHelpers.ts
import type { SelectionListDto } from "@/core/components/Generic";

/**
 * تبدیل یک enum عددی به SelectionListDto.
 * 
 * @param enumObj خود enum
 * @param labels اختیاری — keyed by enum VALUE (مثل [IndicatorType.Indicator]: "شاخص")
 *               یا keyed by enum KEY (مثل { Indicator: "شاخص" })
 * 
 * - value = String(enum value) → با data در DB هم‌خوان
 * - label = enum key (نام انگلیسی)
 * - display = برچسب فارسی، یا در نبودش label
 */
export function enumToSelectionList<T extends Record<string, string | number>>(
  enumObj: T,
  labels?: Partial<Record<string | number, string>>,
): SelectionListDto[] {
  return Object.entries(enumObj)
    .filter(([key]) => isNaN(Number(key)))
    .map(([key, value]) => ({
      value: String(value),
      label: key,
      display: labels?.[value] ?? labels?.[key] ?? key,
    }));
}