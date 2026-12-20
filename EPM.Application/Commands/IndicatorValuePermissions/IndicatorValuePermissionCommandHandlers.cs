using Core.Shared.Results;
using EPM.Application.Abstractions.IndicatorValuePermissions;
using MediatR;
using Microsoft.Extensions.Logging;

namespace EPM.Application.Commands.IndicatorValuePermissions;

public class CreateIndicatorValuePermissionCommandHandler
    : IRequestHandler<CreateIndicatorValuePermissionCommand, Result<Guid>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<CreateIndicatorValuePermissionCommandHandler> _logger;

    public CreateIndicatorValuePermissionCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<CreateIndicatorValuePermissionCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<Guid>> Handle(
        CreateIndicatorValuePermissionCommand request, CancellationToken ct)
    {
        try
        {
            var id = await _service.CreateAsync(request, ct);
            return Result<Guid>.Ok(id);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to create IndicatorValue permission");
            return Result<Guid>.Fail(ex.Message);
        }
    }
}

public class UpdateIndicatorValuePermissionCommandHandler
    : IRequestHandler<UpdateIndicatorValuePermissionCommand, Result<bool>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<UpdateIndicatorValuePermissionCommandHandler> _logger;

    public UpdateIndicatorValuePermissionCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<UpdateIndicatorValuePermissionCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<bool>> Handle(
        UpdateIndicatorValuePermissionCommand request, CancellationToken ct)
    {
        try
        {
            var ok = await _service.UpdateAsync(request, ct);
            return Result<bool>.Ok(ok);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to update IndicatorValue permission");
            return Result<bool>.Fail(ex.Message);
        }
    }
}

public class DeleteIndicatorValuePermissionCommandHandler
    : IRequestHandler<DeleteIndicatorValuePermissionCommand, Result<bool>>
{
    private readonly IIndicatorValuePermissionService _service;
    private readonly ILogger<DeleteIndicatorValuePermissionCommandHandler> _logger;

    public DeleteIndicatorValuePermissionCommandHandler(
        IIndicatorValuePermissionService service,
        ILogger<DeleteIndicatorValuePermissionCommandHandler> logger)
    {
        _service = service;
        _logger = logger;
    }

    public async Task<Result<bool>> Handle(
        DeleteIndicatorValuePermissionCommand request, CancellationToken ct)
    {
        try
        {
            var ok = await _service.DeleteAsync(request.Id, ct);
            return Result<bool>.Ok(ok);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to delete IndicatorValue permission");
            return Result<bool>.Fail(ex.Message);
        }
    }
}