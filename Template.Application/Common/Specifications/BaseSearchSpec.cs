using System.Linq.Expressions;
using Core.Domain.Common;
using Core.Domain.Common.EntityProperties;
using Core.Domain.Specifications;

namespace Template.Application.Common.Specifications;

public abstract class BaseSearchSpec<T> : BaseSpecification<T>
    where T : BaseEntity, ISoftRemovable
{
    protected BaseSearchSpec(Expression<Func<T, bool>> criteria)
        : base(And(x => x.IsRemove != true, criteria)) { }

    private static Expression<Func<T, bool>> And(
        Expression<Func<T, bool>> left,
        Expression<Func<T, bool>> right)
    {
        var p = left.Parameters[0];
        var rightBody = new ReplaceParamVisitor(right.Parameters[0], p).Visit(right.Body)!;
        return Expression.Lambda<Func<T, bool>>(
            Expression.AndAlso(left.Body, rightBody), p);
    }

    private sealed class ReplaceParamVisitor : ExpressionVisitor
    {
        private readonly ParameterExpression _from, _to;
        public ReplaceParamVisitor(ParameterExpression from, ParameterExpression to)
        { _from = from; _to = to; }
        protected override Expression VisitParameter(ParameterExpression node)
            => node == _from ? _to : base.VisitParameter(node);
    }
}