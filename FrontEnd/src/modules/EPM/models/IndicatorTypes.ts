//src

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
}
export interface GetIndicatorListQuery {
  searchText?: string | null; 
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

export enum IndicatorPeriod
{
    Annual = 51,
    Biannoal = 52,
    Seassional = 53,
    Monthly = 54,
    Weekly = 55,
    Day=56,
    Shift = 57,
    Hour = 58
}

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

export enum IndicatorDesirability
{
    Nothing = 150,
    Ascending = 151,
    Decending = 152,
    Stable = 153

}