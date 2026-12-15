export interface SelectionListDto {
  value: string;
  label: string;
  display?: string | null;
  /** برای داده‌های درختی — id والد یا null/undefined برای ریشه */
  parentValue?: string | null;
}