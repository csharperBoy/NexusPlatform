using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums.Authorization;
using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Queries.IndicatorValuePermissions;

public record CheckIndicatorValueAccessQuery(
    Guid UserId,
    Guid IndicatorId,
    PermissionAction? Action = null
) : IRequest<Result<AccessInquiryResult>>;

public class CheckIndicatorValueAccessQueryHandler
    : IRequestHandler<CheckIndicatorValueAccessQuery, Result<AccessInquiryResult>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<CheckIndicatorValueAccessQueryHandler> _logger;

    public CheckIndicatorValueAccessQueryHandler(
        IIndicatorValuePermissionService service,
        ILogger<CheckIndicatorValueAccessQueryHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<AccessInquiryResult>> Handle(
        CheckIndicatorValueAccessQuery request, CancellationToken ct)
    {
        try
        {
            var result = await _service.CheckAccessAsync(
                request.UserId,
                request.IndicatorId,
                request.Action,
                ct);
            return Result<AccessInquiryResult>.Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return Result<AccessInquiryResult>.Fail(ex.Message);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,
                "Failed to check access for user {UserId} on indicator {IndicatorId}",
                request.UserId, request.IndicatorId);
            return Result<AccessInquiryResult>.Fail(ex.Message);
        }
    }
}