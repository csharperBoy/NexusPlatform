using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicator;

public record DeleteIndicatorCommand(Guid Id, string? Title = null) : DeleteCommand<Guid>;

public class DeleteIndicatorCommandHandler
    : DeleteCommandHandler<DeleteIndicatorCommand, Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand>
{
    public DeleteIndicatorCommandHandler(
        IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand> service,
        ILogger<DeleteIndicatorCommandHandler> logger) : base(service, logger) { }
}