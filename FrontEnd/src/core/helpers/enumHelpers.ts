// src/modules/Core/helpers/enumHelpers.ts
import type { SelectionListDto } from "@/core/components/Generic";

/**
 * تبدیل enum عددی به SelectionListDto.
 *
 * @param enumObj خود enum
 * @param labels اختیاری — keyed by VALUE (مثل `[IndicatorType.Indicator]: "شاخص"`)
 *               یا keyed by NAME (مثل `{ Indicator: "شاخص" }`).
 *               هر دو پذیرفته می‌شود.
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