using Core.Shared.Results;
using EPM.Application.DTOs.Indicator;
using EPM.Domain.Entities;
using EPM.Domain.Enums;
using Template.Application.Abstractions;

namespace EPM.Application.Abstractions.Indicator;

public interface IIndicatorQueryService : IFlatQueryService<Indicator, IndicatorDto, Guid>
{
    Task<PagedResult<IndicatorDto>> GetListWithFiltersAsync(
        string? search, IndicatorType? type, DateTime? effectiveFrom,
        int? take, int? skip, string? sortBy, string? sortDirection,
        CancellationToken ct = default);
}