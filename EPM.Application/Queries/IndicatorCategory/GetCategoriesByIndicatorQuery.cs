using Core.Shared.DTOs;
using Core.Shared.Results;
using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Handlers;
using Template.Application.Common.Queries;

namespace EPM.Application.Queries.IndicatorCategory;

public record GetCategoriesByIndicatorQuery(Guid IndicatorId)
    : GetRightsByLeftQuery<Guid>(IndicatorId);

public class GetCategoriesByIndicatorQueryHandler
    : GetRightsByLeftQueryHandler<GetCategoriesByIndicatorQuery, Indicator, Category, Guid>
{
    public GetCategoriesByIndicatorQueryHandler(
        IAssociationQueryService<Indicator, Category, Guid> service,
        ILogger<GetCategoriesByIndicatorQueryHandler> logger) : base(service, logger) { }
}