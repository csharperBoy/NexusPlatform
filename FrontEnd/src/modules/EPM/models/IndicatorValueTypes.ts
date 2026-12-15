// src/modules/EPM/models/IndicatorValueTypes.ts

/**
 * نوع مقدار شاخص — مقادیر enum را از دامنه/بک‌اند جایگذاری کن.
 * این مقادیر در C# به‌صورت enum تعریف می‌شوند و به‌صورت عدد به فرانت می‌رسند.
 */
export enum IndicatorValueType {
  // TODO: مقادیر واقعی را از EPM.Domain.Enums.IndicatorValueType بردار
  Actual = 1,
  Target = 2,
  // ...
}

export interface IndicatorValueDto {
  id: string;
  fkIndicatorId: string;
  type: IndicatorValueType;
  lkpShift: string;
  dateTime: string; // ISO date
  value: number;
  valueCumulative: number;
  description?: string | null;
  permissions?: {
    canEdit: boolean;
    canDelete: boolean;
    fields?: Record<string, boolean>;
  };
}

export interface CreateIndicatorValueCommand {
  type: IndicatorValueType;
  lkpShift: string;
  dateTime: string;
  value: number;
  valueCumulative: number;
  description?: string | null;
}

export interface UpdateIndicatorValueCommand {
  id: string;
  type?: IndicatorValueType;
  lkpShift?: string;
  dateTime?: string;
  value?: number;
  valueCumulative?: number;
  description?: string | null;
}