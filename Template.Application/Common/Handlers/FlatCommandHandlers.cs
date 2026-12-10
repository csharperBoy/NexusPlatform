using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Shared.Results;
using MediatR;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;

namespace Template.Application.Common.Handlers;

public abstract class CreateCommandHandler<TCmd, TEntity, TKey, TUpdateCmd>
    : IRequestHandler<TCmd, Result<TKey>>
    where TCmd : CreateCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TUpdateCmd : UpdateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCmd, TUpdateCmd> Service;
    protected readonly ILogger Logger;

    protected CreateCommandHandler(
        IFlatCommandService<TEntity, TKey, TCmd, TUpdateCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<TKey>> Handle(TCmd request, CancellationToken ct)
    {
        try
        {
            Logger.LogInformation("Creating {Entity}", typeof(TEntity).Name);
            var id = await Service.CreateAsync(request, ct);
            await Service.SaveAsync(ct);
            Logger.LogInformation("{Entity} created: {Id}", typeof(TEntity).Name, id);
            return Result<TKey>.Ok(id);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to create {Entity}", typeof(TEntity).Name);
            return Result<TKey>.Fail(ex.Message);
        }
    }
}

public abstract class UpdateCommandHandler<TCmd, TEntity, TKey, TCreateCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : UpdateCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TCreateCmd : CreateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCreateCmd, TCmd> Service;
    protected readonly ILogger Logger;

    protected UpdateCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        try
        {
            Logger.LogInformation("Updating {Entity}: {Id}", typeof(TEntity).Name, request.Id);
            var hasChange = await Service.UpdateAsync(request, ct);
            await Service.SaveAsync(ct);
            return Result<bool>.Ok(hasChange);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to update {Entity}: {Id}", typeof(TEntity).Name, request.Id);
            return Result<bool>.Fail(ex.Message);
        }
    }
}

public abstract class DeleteCommandHandler<TCmd, TEntity, TKey, TCreateCmd, TUpdateCmd>
    : IRequestHandler<TCmd, Result<bool>>
    where TCmd : DeleteCommand<TKey>
    where TEntity : BaseEntity
    where TKey : IEquatable<TKey>
    where TCreateCmd : CreateCommand<TKey>
    where TUpdateCmd : UpdateCommand<TKey>
{
    protected readonly IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> Service;
    protected readonly ILogger Logger;

    protected DeleteCommandHandler(
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service,
        ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        try
        {
            Logger.LogInformation("Deleting {Entity}: {Id}", typeof(TEntity).Name, request.Id);
            await Service.DeleteAsync(request.Id, ct);
            await Service.SaveAsync(ct);
            return Result<bool>.Ok(true);
        }
        catch (Exception ex)
        {
            Logger.LogError(ex, "Failed to delete {Entity}: {Id}", typeof(TEntity).Name, request.Id);
            return Result<bool>.Fail(ex.Message);
        }
    }
}