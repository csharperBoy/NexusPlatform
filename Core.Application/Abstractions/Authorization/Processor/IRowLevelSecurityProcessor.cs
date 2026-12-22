using Core.Domain.Common;
using Core.Domain.Enums;
using Core.Domain.Interfaces;
using Core.Shared.Enums.Authorization;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Core.Application.Abstractions.Authorization.Processor
{
    public interface IRowLevelSecurityProcessor<TEntity>
        where TEntity : class
    {

        Task<IQueryable<TEntity>> ApplyFilter(IQueryable<TEntity> query) ;

        Task CheckPermissionAsync(TEntity entity, PermissionAction action, DbContext? dbContext = null);
        Task SetOwnerDefaults(TEntity entity) ;

    }
}
