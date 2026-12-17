using Core.Application.Abstractions;
using Core.Application.Abstractions.Caching.PublicService;
using Core.Domain.Specifications;
using EPM.Application.Abstractions.IndicatorValues;
using EPM.Application.Commands.IndicatorValues;
using EPM.Application.DTOs.Indicators;
using EPM.Application.Specifications.IndicatorValues;
using EPM.Domain.Entities;
using EPM.Infrastructure.Data;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Services;

namespace EPM.Infrastructure.Services.IndicatorValues;

public class IndicatorValueService
    : MasterDetailServiceBase<
        EpmDbContext, IndicatorValue, Indicator, IndicatorValueDto, Guid, Guid,
        CreateIndicatorValueCommand, UpdateIndicatorValueCommand, DeleteIndicatorValueCommand>,
      IIndicatorValueService
{
    public IndicatorValueService(
        IRepository<EpmDbContext, IndicatorValue, Guid> repository,
        IUnitOfWork<EpmDbContext> unitOfWork,
        ISpecificationRepository<IndicatorValue, Guid> specs,
        ICachePublicService cache,
        ILogger<IndicatorValueService> logger)
        : base(repository, unitOfWork, specs, cache, logger) { }

    protected override string CacheKeyPrefix => "epm:indicatorvalue";

    protected override ISpecification<IndicatorValue> CreateBatchListSpec(
    IReadOnlyList<Guid> masterIds)
    => new IndicatorValueBatchSpec(masterIds);

    protected override IndicatorValue CreateEntity(CreateIndicatorValueCommand cmd) => new()
    {
        FkIndicatorId = cmd.MasterId,
        Type = cmd.Type,
        LkpShift = cmd.LkpShift,
        DateTime = cmd.DateTime,
        Value = cmd.Value,
        ValueCumulative = cmd.ValueCumulative,
        Description = cmd.Description
    };

    protected override bool ApplyChanges(IndicatorValue entity, UpdateIndicatorValueCommand cmd)
    {
        var changed = false;
        if (cmd.Type.IsSet && cmd.Type.Value != entity.Type) { entity.Type = cmd.Type.Value; changed = true; }
        if (cmd.LkpShift.IsSet && cmd.LkpShift.Value != entity.LkpShift) { entity.LkpShift = cmd.LkpShift.Value; changed = true; }
        if (cmd.DateTime.IsSet && cmd.DateTime.Value != entity.DateTime) { entity.DateTime = cmd.DateTime.Value; changed = true; }
        if (cmd.Value.IsSet && cmd.Value.Value != entity.Value) { entity.Value = cmd.Value.Value; changed = true; }
        if (cmd.ValueCumulative.IsSet && cmd.ValueCumulative.Value != entity.ValueCumulative) { entity.ValueCumulative = cmd.ValueCumulative.Value; changed = true; }
        if (cmd.Description.IsSet && !string.Equals(cmd.Description.Value, entity.Description, StringComparison.Ordinal))
        {
            entity.Description = cmd.Description.Value;
            changed = true;
        }
        return changed;
    }

    protected override void RaiseChangeEvent(IndicatorValue entity)
    {
        // Cache invalidation handled by MasterDetailServiceBase.SaveAsync via CacheKeyPrefix.
        // Cross-entity invalidation (e.g. epm:indicator:*) can be added here if needed via a domain event.
    }

    protected override IndicatorValueDto MapToDto(IndicatorValue entity) => new()
    {
        Id = entity.Id,
        FkIndicatorId = entity.FkIndicatorId,
        Type = entity.Type,
        LkpShift = entity.LkpShift,
        DateTime = entity.DateTime,
        Value = entity.Value,
        ValueCumulative = entity.ValueCumulative,
        Description = entity.Description,
        Permissions = new Core.Shared.Results.RecordPermissions(true, true, null)
    };

    protected override ISpecification<IndicatorValue> CreateListSpec(Guid masterId, int? take, int? skip)
        => new IndicatorValueListSpec(masterId, take, skip);

    /// <summary>
    /// چک یکتایی بر اساس <c>UNQ_IndicatorValue (FkIndicatorId, DateTime, Type, LkpShift)</c>.
    ///
    /// نکته‌ی مهم: این index در DB <c>HasFilter</c> ندارد، پس رکوردهای soft-deleted
    /// (IsRemove=true) هم کلید یکتا را اشغال می‌کنند. به همین دلیل عمداً <c>IsRemove</c>
    /// را در شرط نمی‌گذاریم — هم‌راستا با رفتار DB. اگر روزی index به filtered تغییر کرد
    /// (مثلاً <c>HasFilter("[IsRemove] = 0")</c>)، این متد هم باید <c>x.IsRemove == false</c> بگیرد.
    /// </summary>
    protected override async Task ValidateCreateAsync(IndicatorValue entity, CancellationToken ct)
    {
        var exists = await Repository.CountAsync(x =>
            x.FkIndicatorId == entity.FkIndicatorId &&
            x.DateTime == entity.DateTime &&
            x.Type == entity.Type &&
            x.LkpShift == entity.LkpShift) > 0;

        if (exists)
            throw new InvalidOperationException(
                $"IndicatorValue already exists for (Indicator={entity.FkIndicatorId}, " +
                $"DateTime={entity.DateTime:O}, Type={entity.Type}, Shift={entity.LkpShift}).");
    }

    /// <summary>
    /// مشابه <see cref="ValidateCreateAsync"/>، ولی رکورد جاری را از بررسی خارج می‌کند.
    /// </summary>
    protected override async Task ValidateUpdateAsync(IndicatorValue entity, CancellationToken ct)
    {
        var exists = await Repository.CountAsync(x =>
            x.Id != entity.Id &&
            x.FkIndicatorId == entity.FkIndicatorId &&
            x.DateTime == entity.DateTime &&
            x.Type == entity.Type &&
            x.LkpShift == entity.LkpShift) > 0;

        if (exists)
            throw new InvalidOperationException(
                $"Another IndicatorValue already exists for (Indicator={entity.FkIndicatorId}, " +
                $"DateTime={entity.DateTime:O}, Type={entity.Type}, Shift={entity.LkpShift}).");
    }
}