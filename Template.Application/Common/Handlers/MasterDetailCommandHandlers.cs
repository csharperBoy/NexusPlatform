using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Common.Handlers;

public abstract class MasterDetailCreateCommandHandler<TCmd, TDetail, TMasterKey, TDetailKey, TUpdateCmd, TDeleteCmd>
    : IRequestHandler<TCmd, Result<TDetailKey>>
    where TCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCmd, TUpdateCmd, TDeleteCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailCreateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCmd, TUpdateCmd, TDeleteCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<TDetailKey>> Handle(TCmd request, CancellationToken ct)
    {
        var id = await Service.CreateAsync(request, ct);
        await Service.SaveAsync(ct);
        return Result<TDetailKey>.Ok(id);
    }
}

public abstract class MasterDetailUpdateCommandHandler<TCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TDeleteCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TCmd, TDeleteCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailUpdateCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TCmd, TDeleteCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        var changed = await Service.UpdateAsync(request, ct);
        await Service.SaveAsync(ct);
        return Result<bool>.Ok(changed);
    }
}

public abstract class MasterDetailDeleteCommandHandler<TCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
{
    protected readonly IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TCmd> Service;
    protected readonly ILogger Logger;

    protected MasterDetailDeleteCommandHandler(
        IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        await Service.DeleteAsync(request, ct);
        await Service.SaveAsync(ct);
        return Result<bool>.Ok(true);
    }
}