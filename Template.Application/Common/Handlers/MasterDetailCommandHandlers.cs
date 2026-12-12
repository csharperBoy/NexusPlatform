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
    where TCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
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
        try
        {
            var id = await Service.CreateAsync(request, ct);
            await Service.SaveAsync(ct);
            return Result<TDetailKey>.Ok(id);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to create {Detail} for {Master}", typeof(TDetail).Name, request.MasterId);
            return Result<TDetailKey>.Fail(ex.Message);
        }
    }
}

public abstract class MasterDetailUpdateCommandHandler<TCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TDeleteCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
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
        try
        {
            var changed = await Service.UpdateAsync(request, ct);
            await Service.SaveAsync(ct);
            return Result<bool>.Ok(changed);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to update {Detail}: {Id}", typeof(TDetail).Name, request.Id);
            return Result<bool>.Fail(ex.Message);
        }
    }
}

public abstract class MasterDetailDeleteCommandHandler<TCmd, TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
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
        try
        {
            await Service.DeleteAsync(request, ct);
            await Service.SaveAsync(ct);
            return Result<bool>.Ok(true);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to delete {Detail}: {Id}", typeof(TDetail).Name, request.Id);
            return Result<bool>.Fail(ex.Message);
        }
    }
}