using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorCategories;
using EPM.Application.DTOs.Categories;
using EPM.Application.DTOs.Indicators;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategories;

public record GetCategoriesFullByIndicatorQuery : GetRightsFullQuery<Guid, CategoryDto>
{
    public override Guid LeftId { get; init; }

    public GetCategoriesFullByIndicatorQuery() { }
    public GetCategoriesFullByIndicatorQuery(Guid indicatorId) { LeftId = indicatorId; }
}

public class GetCategoriesFullByIndicatorQueryHandler
    : GetRightsFullQueryHandler<GetCategoriesFullByIndicatorQuery, Indicator, Category, Guid, Guid, IndicatorDto, CategoryDto>
{
    public GetCategoriesFullByIndicatorQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetCategoriesFullByIndicatorQueryHandler> logger) : base(service, logger) { }
}