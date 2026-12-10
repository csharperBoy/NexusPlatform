using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicator;

public record BatchCreateIndicatorCommand(List<CreateIndicatorCommand> Commands)
    : BatchCreateCommand<Guid, CreateIndicatorCommand>(Commands);

public class BatchCreateIndicatorCommandHandler
    : BatchCreateCommandHandler<BatchCreateIndicatorCommand, CreateIndicatorCommand, Indicator, Guid, UpdateIndicatorCommand>
{
    public BatchCreateIndicatorCommandHandler(
        IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand> service,
        ILogger<BatchCreateIndicatorCommandHandler> logger) : base(service, logger) { }
}