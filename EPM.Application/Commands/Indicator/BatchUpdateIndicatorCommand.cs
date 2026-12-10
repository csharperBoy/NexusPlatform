using EPM.Application.Common.Handlers;
using EPM.Domain.Entities;
using Microsoft.Extensions.Logging;
using Template.Application.Abstractions;
using Template.Application.Common.Commands;
using Template.Application.Common.Handlers;

namespace EPM.Application.Commands.Indicator;

public record BatchUpdateIndicatorCommand(List<UpdateIndicatorCommand> Commands)
    : BatchUpdateCommand<Guid, UpdateIndicatorCommand>(Commands);

public class BatchUpdateIndicatorCommandHandler
    : BatchUpdateCommandHandler<BatchUpdateIndicatorCommand, UpdateIndicatorCommand, Indicator, Guid, CreateIndicatorCommand>
{
    public BatchUpdateIndicatorCommandHandler(
        IFlatCommandService<Indicator, Guid, CreateIndicatorCommand, UpdateIndicatorCommand> service,
        ILogger<BatchUpdateIndicatorCommandHandler> logger) : base(service, logger) { }
}