using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Domain.Enums
{
    public enum IndicatorType
    {
        Indicator = 29,
        Action = 30
    }

    public enum IndicatorManuality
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

    public enum IndicatorPeriod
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

    public enum IndicatorMeasure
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

    public enum IndicatorDesirability
    {
        Nothing = 150,
        Ascending = 151,
        Decending = 152,
        Stable = 153

    }

    //public enum IndicatorForm
    //{
    //    Others = 1,
    //    Assurance = 2,
    //    ProfitAndLoss = 3,
    //    ResourceAndUses = 4,
    //    BanksInventory = 5,
    //    Bourse = 6,
    //    PromotionOffers = 7

    //}
}
