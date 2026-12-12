using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Template.Application.Common.Commands;
using Template.Domain.Abstractions;

namespace Template.Application.Abstractions;

public interface IMasterDetailCommandService<TDetail, TMasterKey, TDetailKey, TCreateCmd, TUpdateCmd, TDeleteCmd>
    where TDetail : BaseEntity, IDetailEntity<TMasterKey>
    where TMasterKey : IEquatable<TMasterKey>
    where TDetailKey : IEquatable<TDetailKey>
    where TCreateCmd : CreateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TUpdateCmd : UpdateCommand<TDetailKey>, IHasMasterId<TMasterKey>
    where TDeleteCmd : DeleteCommand<TDetailKey>, IHasMasterId<TMasterKey>
{
    Task<TDetailKey> CreateAsync(TCreateCmd cmd, CancellationToken ct = default);
    Task<bool> UpdateAsync(TUpdateCmd cmd, CancellationToken ct = default);
    Task DeleteAsync(TDeleteCmd cmd, CancellationToken ct = default);
    Task SaveAsync(CancellationToken ct = default);
}