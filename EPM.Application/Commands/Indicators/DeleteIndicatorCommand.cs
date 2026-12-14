using EPM.Application.Abstractions.Indicators;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicators;

public record DeleteIndicatorCommand(Guid Id, string? Title = null) : DeleteCommand<Guid>
{
    public override DeleteCommand<Guid> WithId(Guid id) => this with { Id = id };
}

public class DeleteIndicatorCommandHandler
    : DeleteCommandHandler<DeleteIndicatorCommand, Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>
{
    public DeleteIndicatorCommandHandler(
        IIndicatorService service,
        ILogger<DeleteIndicatorCommandHandler> logger) : base(service, logger) { }
}