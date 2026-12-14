using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Abstractions;

public interface IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateMasterCommand<TMasterKey, TDetailKey>
    where TUpdateCmd : UpdateMasterCommand<TMasterKey, TDetailKey>
    where TDeleteCmd : DeleteMasterCommand<TMasterKey, TDetailKey>
{
    Task<TDetailKey> CreateAsync(TCreateCmd cmd, CancellationToken ct = default);
    Task<bool> UpdateAsync(TUpdateCmd cmd, CancellationToken ct = default);
    Task DeleteAsync(TDeleteCmd cmd, CancellationToken ct = default);
    Task SaveAsync(CancellationToken ct = default);
}