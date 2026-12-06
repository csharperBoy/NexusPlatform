using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace EPM.Application.Helper
{
    public static class EpmCacheKeyHelper
    {
        public static string epm_Base { get; set; } = "epm";
        
        /*================ Category ===============*/
        public static string epm_Category { get; set; } = $"{epm_Base}:category";
        public static string epm_Category_GetList { get; set; } = $"{epm_Category}:getlist";
        public static string epm_Category_GetSelectionList { get; set; } = $"{epm_Category}:getselectionlist";

        /*================ Indicator ===============*/
        public static string epm_Indicator { get; set; } = $"{epm_Base}:indicator";
        public static string epm_Indicator_GetList { get; set; } = $"{epm_Indicator}:getlist";
        public static string epm_Indicator_GetSelectionList { get; set; } = $"{epm_Indicator}:getselectionlist";
    }
}
