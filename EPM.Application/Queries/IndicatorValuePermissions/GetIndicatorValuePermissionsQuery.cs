using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using EPM.Application.DTOs.IndicatorValuePermissions;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.IndicatorValuePermissions;

public record GetIndicatorValuePermissionsQuery(
    string? SearchText = null,
    IReadOnlyList<Guid>? IndicatorIds = null,
    IReadOnlyList<Guid>? PersonIds = null,
    IReadOnlyList<Guid>? PostIds = null,
    int? Take = null,
    int? Skip = null
) : IRequest<Result<PagedResult<IndicatorValuePermissionDto>>>;

public class GetIndicatorValuePermissionsQueryHandler
    : IRequestHandler<GetIndicatorValuePermissionsQuery, Result<PagedResult<IndicatorValuePermissionDto>>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<GetIndicatorValuePermissionsQueryHandler> _logger;

    public GetIndicatorValuePermissionsQueryHandler(
        IIndicatorValuePermissionService service,
        ILogger<GetIndicatorValuePermissionsQueryHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<PagedResult<IndicatorValuePermissionDto>>> Handle(
        GetIndicatorValuePermissionsQuery request, CancellationToken ct)
    {
        try
        {
            var result = await _service.GetListAsync(
                request.SearchText,
                request.IndicatorIds,
                request.PersonIds,
                request.PostIds,
                request.Take,
                request.Skip,
                ct);
            return Result<PagedResult<IndicatorValuePermissionDto>>.Ok(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to list IndicatorValue permissions");
            return Result<PagedResult<IndicatorValuePermissionDto>>.Fail(ex.Message);
        }
    }
}

public record GetIndicatorValuePermissionByIdQuery(Guid Id)
    : IRequest<Result<IndicatorValuePermissionDto?>>;

public class GetIndicatorValuePermissionByIdQueryHandler
    : IRequestHandler<GetIndicatorValuePermissionByIdQuery, Result<IndicatorValuePermissionDto?>>
{
    private readonly IIndicatorValuePermissionService _service;
    public GetIndicatorValuePermissionByIdQueryHandler(IIndicatorValuePermissionService service)
        => _service = service;

    public async Task<Result<IndicatorValuePermissionDto?>> Handle(
        GetIndicatorValuePermissionByIdQuery request, CancellationToken ct)
        => Result<IndicatorValuePermissionDto?>.Ok(
            await _service.GetByIdAsync(request.Id, ct));
}