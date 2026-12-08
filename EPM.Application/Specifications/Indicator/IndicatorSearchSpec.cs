using Core.Domain.Specifications;
using EPM.Domain.Enums;
using MediatR;
using static Microsoft.EntityFrameworkCore.DbLoggerCategory;

namespace EPM.Application.Specifications.Indicator;

public sealed class IndicatorSearchSpec : BaseSpecification<EPM.Domain.Entities.Indicator>
{
    public IndicatorSearchSpec(string? search, IndicatorType? type = null, DateTime? effectiveFrom = null, int? take = null, int? skip = null, string? sortBy = null, string? sortDirection = null)
        : base(r => r.IsRemove != true &&
                (type == null || r.Type == type) &&
                (effectiveFrom == null || r.EffectiveFrom == effectiveFrom) &&

            (search == null ||
             (r.Code != null && r.Code.Contains(search.Trim())) ||
             (r.Title != null && r.Title.Contains(search.Trim())) ||
             (r.Description != null && r.Description.Contains(search.Trim())))


        )
    {
        if (take > 0 && take != null)
            ApplyPaging( skip ?? 0, take.Value);

        if (!string.IsNullOrWhiteSpace(sortBy))
        {
            var desc = string.Equals(sortDirection, "desc", StringComparison.OrdinalIgnoreCase);
            switch (sortBy)
            {
               case "title":
                    if (desc)
                        ApplyOrderByDescending(i => i.Title);
                    else
                        ApplyOrderBy(i => i.Title);
                    break;
                case "code":
                    if (desc)
                        ApplyOrderByDescending(i => i.Code);
                    else
                        ApplyOrderBy(i => i.Code);
                    break;
                    case "effectiveFrom":
                    if (desc)
                        ApplyOrderByDescending(i => i.EffectiveFrom);
                    else
                        ApplyOrderBy(i => i.EffectiveFrom);
                    break;
                    
                default:
                    ApplyOrderByDescending(i => i.CreatedAt);
                    break;
            }            
        }
        else
        {
            ApplyOrderByDescending(indicator => indicator.CreatedAt);
        }
    }
}