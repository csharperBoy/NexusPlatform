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
        IFlatCommandService<TEntity, TKey, TCmd, TUpdateCmd> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<TKey>> Handle(TCmd request, CancellationToken ct)
    {
        var id = await Service.CreateAsync(request, ct);
        await Service.SaveAsync(ct);
        return Result<TKey>.Ok(id);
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
        IFlatCommandService<TEntity, TKey, TCreateCmd, TCmd> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        var hasChange = await Service.UpdateAsync(request, ct);
        await Service.SaveAsync(ct);
        return Result<bool>.Ok(hasChange);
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
        IFlatCommandService<TEntity, TKey, TCreateCmd, TUpdateCmd> service, ILogger logger)
    {
        Service = service;
        Logger = logger;
    }

    public virtual async Task<Result<bool>> Handle(TCmd request, CancellationToken ct)
    {
        await Service.DeleteAsync(request.Id, ct);
        await Service.SaveAsync(ct);
        return Result<bool>.Ok(true);
    }
}