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

public record GetIndicatorsFullByCategoryQuery : GetLeftsFullQuery<Guid, IndicatorDto>
{
    public override Guid RightId { get; init; }

    public GetIndicatorsFullByCategoryQuery() { }
    public GetIndicatorsFullByCategoryQuery(Guid categoryId) => RightId = categoryId;
}

public class GetIndicatorsFullByCategoryQueryHandler
    : GetLeftsFullQueryHandler<GetIndicatorsFullByCategoryQuery, Indicator, Category, Guid, Guid, IndicatorDto, CategoryDto>
{
    public GetIndicatorsFullByCategoryQueryHandler(
        IIndicatorCategoryService service,
        ILogger<GetIndicatorsFullByCategoryQueryHandler> logger) : base(service, logger) { }
}