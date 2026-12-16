// src/modules/EPM/models/IndicatorValueTypes.ts

export enum IndicatorValueType {
  Nothing = 154,
  Foresight = 155,
  Target = 156,
  Performance = 157,
}

export const IndicatorValueTypeLabels: Record<IndicatorValueType, string> = {
  [IndicatorValueType.Nothing]: 'بدون نوع',
  [IndicatorValueType.Foresight]: 'پیش‌بینی',
  [IndicatorValueType.Target]: 'هدف',
  [IndicatorValueType.Performance]: 'عملکرد',
};

export interface IndicatorValueDto {
  id: string;
  fkIndicatorId: string;
  type: IndicatorValueType;
  /** TODO: در آینده FK به جدول Lookup (Shifts). فعلاً رشته‌ی آزاد. */
  lkpShift: string;
  dateTime: string; // ISO date string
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