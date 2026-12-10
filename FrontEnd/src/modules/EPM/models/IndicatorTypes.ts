//src/modules/EPM/models/IndicatorTypes.ts

import { BaseEntity } from "@/core/components/Generic/api/entities";


export interface IndicatorDto  extends BaseEntity {
 
   id: string;
  code: string;
  title: string;
   type:IndicatorType;
   manuality: IndicatorManuality;
   period:IndicatorPeriod;
   measure:IndicatorMeasure;
   desirability:IndicatorDesirability;
   lkpForm?:string | null;
   formula?:string | null;
   effectiveFrom?: Date | null;
   effectiveTo?: Date | null;
   isCurrent: boolean;
  description?: string | null;
  categoryIds?: string[] | null;
}
export interface GetIndicatorListQuery {
  searchText?: string | null; 
  type?: IndicatorType | null; 
  effectiveFrom?: Date | null; 
  take?: number | null;
  skip?: number | null;
}
export interface GetIndicatorSelectionListQuery {
  searchText?: string | null; 
}
export interface CreateIndicatorCommand {
 code: string;
  title: string;
   type:IndicatorType;
   manuality: IndicatorManuality;
   period:IndicatorPeriod;
   measure:IndicatorMeasure;
   desirability:IndicatorDesirability;
   lkpForm?:string | null;
   formula?:string | null;
   effectiveFrom?: Date | null;
   effectiveTo?: Date | null;
   isCurrent: boolean;
  description?: string | null;
  categoryIds?: string[] | null;
}

export interface UpdateIndicatorCommand {
  id: string;
  code: string;
  title: string;
   type:IndicatorType;
   manuality: IndicatorManuality;
   period:IndicatorPeriod;
   measure:IndicatorMeasure;
   desirability:IndicatorDesirability;
   lkpForm?:string | null;
   formula?:string | null;
   effectiveFrom?: Date | null;
   effectiveTo?: Date | null;
   isCurrent: boolean;
  description?: string | null;
  categoryIds?: string[] | null;
}
export interface DeleteIndicatorCommand {
  id: string;
  title?: string | null;
}

export enum IndicatorType
{
    Indicator = 29,
    Action = 30
}
export const IndicatorTypeLabels: Record<IndicatorType, string> = {
  [IndicatorType.Indicator]: "شاخص",
  [IndicatorType.Action]: "اقدام",
};

export enum IndicatorManuality
{
    Nothing = 21,
    Foresight = 22,
    Target = 23,
    Performance = 24,
    FT = 25,
    FP = 26,
    TP = 27,
    FTP = 28
}

export const IndicatorManualityLabels: Record<IndicatorManuality, string> = {
  [IndicatorManuality.Nothing]: "بدون ماهیت",
  [IndicatorManuality.Foresight]: "پیش‌بینی",
  [IndicatorManuality.Target]: "هدف",
  [IndicatorManuality.Performance]: "عملکرد",
  [IndicatorManuality.FT]: "پیش‌بینی-هدف",
  [IndicatorManuality.FP]: "پیش‌بینی-عملکرد",
  [IndicatorManuality.TP]: "هدف-عملکرد",
  [IndicatorManuality.FTP]: "پیش‌بینی-هدف-عملکرد",
};


export enum IndicatorPeriod
{
    Annual = 51,
    Biannual = 52,
    Seasonal = 53,
    Monthly = 54,
    Weekly = 55,
    Day=56,
    Shift = 57,
    Hour = 58
}
export const IndicatorPeriodLabels: Record<IndicatorPeriod, string> = {
  [IndicatorPeriod.Annual]: "سالانه",
  [IndicatorPeriod.Biannual]: "نیم سالانه",
  [IndicatorPeriod.Seasonal ]: "فصلی",
  [IndicatorPeriod.Monthly]: "ماهانه",
  [IndicatorPeriod.Weekly]: "هفتگی",
  [IndicatorPeriod.Day]: "روزانه",
  [IndicatorPeriod.Shift]: "شیفتی",
  [IndicatorPeriod.Hour]: "ساعتی",
};

export enum IndicatorMeasure
{
   Nothing = 59,
   Percentage=60,
   Quantity=61,
   Ton=62,
   KiloGram=63,
   Gram=64,
   KiloMeter=65,
   Meter=66,
   MiliMeter=67,
    Litr=68,
    MiliLitr=69,
   Watt=70,
   KiloWatt=71,
   WattPerHour=72,
   KiloWattPerHour=73
}
export const IndicatorMeasureLabels: Record<IndicatorMeasure, string> = {
  [IndicatorMeasure.Nothing]: "بدون واحد",
  [IndicatorMeasure.Percentage]: "درصد",
  [IndicatorMeasure.Quantity]: "تعداد",
  [IndicatorMeasure.Ton]: "تن",
  [IndicatorMeasure.KiloGram]: "کیلوگرم",
  [IndicatorMeasure.Gram]: "گرم",
  [IndicatorMeasure.KiloMeter]: "کیلومتر",
  [IndicatorMeasure.Meter]: "متر",
  [IndicatorMeasure.MiliMeter]: "میلی‌متر",
  [IndicatorMeasure.Litr]: "لیتر",
  [IndicatorMeasure.MiliLitr]: "میلی‌لیتر",
  [IndicatorMeasure.Watt]: "وات",
  [IndicatorMeasure.KiloWatt]: "کیلووات",
  [IndicatorMeasure.WattPerHour]: "وات‌ساعت",
  [IndicatorMeasure.KiloWattPerHour]: "کیلووات‌ساعت",
};

export enum IndicatorDesirability
{
    Nothing = 150,
    Ascending = 151,
    Decending = 152,
    Stable = 153

}
export const IndicatorDesirabilityLabels: Record<IndicatorDesirability, string> = {
  [IndicatorDesirability.Nothing]: "بدون مطلوبیت",
  [IndicatorDesirability.Ascending]: "صعودی (بیشتر بهتر)",
  [IndicatorDesirability.Decending]: "نزولی (کمتر بهتر)",
  [IndicatorDesirability.Stable]: "پایدار",
};



