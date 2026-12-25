
using Authorization.Infrastructure.Services;
using Core.Application.Context;
using Core.Shared.DTOs.Authorization;
using Core.Shared.Enums;
using Core.Shared.Enums.Authorization;


namespace Authorization.Tests;

/// <summary>
/// تست کامل منطق ارزیابی مجوزها (PermissionEvaluator).
/// هر تست باید:
/// - ورودی مشخص (UserDataContext + contextValues + action)
/// - خروجی مشخص (Decision + Conditions + AppliedPermissions)
/// داشته باشد.
/// 
/// این تست‌ها regression guard هستند: هر تغییر در PermissionEvaluator
/// باید بدون شکستن این تست‌ها اعمال شود.
/// </summary>
public class PermissionEvaluatorTests
{
    private readonly PermissionEvaluator _evaluator = new();

    private const string ResourceKey = "epm.indicatorvalue";
    private const int IndicatorValueTypeForesight = 155;
    private const int IndicatorValueTypeTarget = 156;
    private const int IndicatorValueTypePerformance = 157;
    private const int IndicatorTypeAction = 30;
    private const int IndicatorTypeIndicator = 29;

    // ═══════════════════════════════════════════════════════════
    //  Helpers
    // ═══════════════════════════════════════════════════════════

    private static UserDataContext CreateContext(
        Guid? userId = null,
        Guid? partyId = null,
        Guid?[]? orgUnits = null,
        Guid?[]? orgUnitsWithDescendants = null,
        params PermissionDto[] permissions)
    {
        return UserDataContext.Create(
            userId: userId ?? Guid.NewGuid(),
            userPermissionAssigneeId: Guid.NewGuid(),
            userName: "test",
            partyId: partyId,
            partyPermissionAssigneeId: null,
            organizationUnitIds: orgUnits ?? Array.Empty<Guid?>(),
            postIds: null,
            postPermissionAssigneeIds: null,
            roleIds: null,
            rolePermissionAssigneeIds: null,
            permissions: permissions,
            organizationUnitIdsWithDescendants: orgUnitsWithDescendants);
    }

    private static PermissionDto CreatePermission(
        AssigneeType assigneeType,
        PermissionAction action,
        PermissionEffect effect,
        string resourceKey = ResourceKey,
        PermissionRuleDto[]? rules = null,
        ScopeDto[]? scopes = null,
        DateTime? effectiveFrom = null,
        DateTime? expiresAt = null,
        bool isActive = true)
    {
        return new PermissionDto
        {
            Id = Guid.NewGuid(),
            ResourceKey = resourceKey,
            Action = action,
            Effect = effect,
            AssigneeType = assigneeType,
            AssigneeId = Guid.NewGuid(),
            IsActive = isActive,
            EffectiveFrom = effectiveFrom,
            ExpiresAt = expiresAt,
            rules = rules?.ToList() ?? new(),
            Scopes = scopes?.ToList() ?? new(),
        };
    }

    private static PermissionRuleDto Rule(
        string fieldName,
        string value,
        ComparisonOperator op = ComparisonOperator.Equal,
        int? groupOrder = 1,
        LogicalOperator? logicalOperator = null,
        string? joinEntity = null)
    {
        return new PermissionRuleDto
        {
            FieldName = fieldName,
            Operator = op,
            Value = value,
            GroupOrder = groupOrder,
            LogicalOperator = logicalOperator,
            JoinEntity = joinEntity,
            JoinLocalKey = joinEntity != null ? "FkIndicatorId" : null,
            JoinForeignKey = joinEntity != null ? "Id" : null,
        };
    }

    private static ScopeDto Scope(ScopeType scope, string? joinEntity = null)
    {
        return new ScopeDto
        {
            scope = scope,
            JoinEntity = joinEntity,
            JoinLocalKey = joinEntity != null ? "FkIndicatorId" : null,
            JoinForeignKey = joinEntity != null ? "Id" : null,
        };
    }

    private static Dictionary<string, object?> Ctx(
        Guid? indicatorId = null,
        int valueType = IndicatorValueTypeForesight,
        int indicatorType = IndicatorTypeAction,
        Guid? ownerPersonId = null,
        Guid? ownerUnitId = null,
        Guid? ownerUserId = null)
    {
        var d = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            ["FkIndicatorId"] = indicatorId ?? Guid.NewGuid(),
            ["Type"] = valueType,
            ["Indicator.Id"] = indicatorId ?? Guid.NewGuid(),
            ["Indicator.Type"] = indicatorType,
        };
        if (ownerPersonId.HasValue) d["Indicator.OwnerPersonId"] = ownerPersonId.Value;
        if (ownerUnitId.HasValue) d["Indicator.OwnerOrganizationUnitId"] = ownerUnitId.Value;
        if (ownerUserId.HasValue) d["Indicator.OwnerUserId"] = ownerUserId.Value;
        return d;
    }

    // ═══════════════════════════════════════════════════════════
    //  Basic
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void NoPermissions_ReturnsNoPermission()
    {
        var ctx = CreateContext();
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("NoPermission", result.Decision);
        Assert.False(result.IsUnconditional);
    }

    [Fact]
    public void SingleUserAllow_ReturnsAllow()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx());

        Assert.Equal("Allow", result.Decision);
        Assert.True(result.IsUnconditional);
    }

    [Fact]
    public void SingleRoleAllow_ReturnsAllow()
    {
        var p = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void SingleUserDeny_ReturnsDeny()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: p);
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void DifferentResource_NotMatched()
    {
        var p = CreatePermission(
            AssigneeType.User,
            PermissionAction.Create,
            PermissionEffect.Allow,
            resourceKey: "some.other.resource");
        var ctx = CreateContext(permissions: p);
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx());

        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void FullAction_GrantsAllActions()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Full, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Update, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Delete, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Export, Ctx()).Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Priority: User > Party > Post > Role
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void UserAllow_OverridesRoleDeny_ReturnsAllow()
    {
        var userAllow = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow);
        var roleDeny = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { userAllow, roleDeny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void UserDeny_OverridesRoleAllow_ReturnsDeny()
    {
        var userDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var roleAllow = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { userDeny, roleAllow });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void PartyAllow_OverridesPostDeny_ReturnsAllow()
    {
        var partyAllow = CreatePermission(AssigneeType.Party, PermissionAction.Read, PermissionEffect.Allow);
        var postDeny = CreatePermission(AssigneeType.Post, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { partyAllow, postDeny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void PostAllow_OverridesRoleDeny_ReturnsAllow()
    {
        var postAllow = CreatePermission(AssigneeType.Post, PermissionAction.Read, PermissionEffect.Allow);
        var roleDeny = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { postAllow, roleDeny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void PartyDeny_OverridesPostAllow_ReturnsDeny()
    {
        var partyDeny = CreatePermission(AssigneeType.Party, PermissionAction.Read, PermissionEffect.Deny);
        var postAllow = CreatePermission(AssigneeType.Post, PermissionAction.Read, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { partyDeny, postAllow });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void UserNoPermission_FallsThroughToRole()
    {
        // User هیچ permissionی ندارد (فقط Role دارد)
        var roleAllow = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: roleAllow);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void UserDeny_PlusNoOtherLevels_ReturnsDeny()
    {
        var userDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: userDeny);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Within-level: Deny wins
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void UserAllowAndDeny_Both_ReturnsDeny()
    {
        var allow = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow);
        var deny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { allow, deny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void PostAllowAndDeny_Both_ReturnsDeny()
    {
        var allow = CreatePermission(AssigneeType.Post, PermissionAction.Read, PermissionEffect.Allow);
        var deny = CreatePermission(AssigneeType.Post, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { allow, deny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Deny", result.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Implicit Read
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void CreateAllow_ImpliesReadAllow()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx()).Decision);
    }

    [Fact]
    public void UpdateAllow_ImpliesReadAllow()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Update, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
    }

    [Fact]
    public void DeleteAllow_ImpliesReadAllow()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Delete, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
    }

    [Fact]
    public void ExportAllow_ImpliesReadAllow()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Export, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
    }

    [Fact]
    public void DeleteAllow_DoesNotImplyCreate()
    {
        var p = CreatePermission(AssigneeType.User, PermissionAction.Delete, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx()).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Delete, Ctx()).Decision);
        Assert.Equal("NoPermission", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx()).Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Read Deny Rule
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void ReadDeny_BlocksUpdate()
    {
        var readDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var updateAllow = CreatePermission(AssigneeType.User, PermissionAction.Update, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { readDeny, updateAllow });

        var readResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("Deny", readResult.Decision);

        var updateResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Update, Ctx());
        Assert.Equal("Deny", updateResult.Decision);
    }

    [Fact]
    public void ReadDeny_BlocksDelete()
    {
        var readDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var deleteAllow = CreatePermission(AssigneeType.User, PermissionAction.Delete, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { readDeny, deleteAllow });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Delete, Ctx());
        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void ReadDeny_BlocksExport()
    {
        var readDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var exportAllow = CreatePermission(AssigneeType.User, PermissionAction.Export, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { readDeny, exportAllow });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Export, Ctx());
        Assert.Equal("Deny", result.Decision);
    }

    [Fact]
    public void ReadDeny_DoesNotBlockCreate()
    {
        // کاربر می‌تواند ایجاد کند (write-only) ولی نمی‌بیند
        var readDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var createAllow = CreatePermission(AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: new[] { readDeny, createAllow });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx());
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ReadDeny_Alone_BlocksUpdateDeleteExport()
    {
        var readDeny = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: readDeny);

        Assert.Equal("Deny", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Update, Ctx()).Decision);
        Assert.Equal("Deny", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Delete, Ctx()).Decision);
        Assert.Equal("Deny", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Export, Ctx()).Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Rules: Direct mode (FkIndicatorId)
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void DirectRule_SingleIndicator_MatchesOnlyThatIndicator()
    {
        var indicatorA = Guid.NewGuid();
        var indicatorB = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow,
            rules: new[] { Rule("FkIndicatorId", indicatorA.ToString()) });
        var ctx = CreateContext(permissions: p);

        var resultA = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx(indicatorId: indicatorA));
        Assert.Equal("Allow", resultA.Decision);

        var resultB = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx(indicatorId: indicatorB));
        Assert.Equal("NoPermission", resultB.Decision);
    }

    [Fact]
    public void DirectRule_MultiIndicator_MatchesAnyOfThem()
    {
        var indicatorA = Guid.NewGuid();
        var indicatorB = Guid.NewGuid();
        var indicatorC = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("FkIndicatorId", indicatorA.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.OR),
                Rule("FkIndicatorId", indicatorB.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.OR),
            });
        var ctx = CreateContext(permissions: p);

        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx(indicatorId: indicatorA)).Decision);
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx(indicatorId: indicatorB)).Decision);
        Assert.Equal("NoPermission", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx(indicatorId: indicatorC)).Decision);
    }

    [Fact]
    public void DirectRule_MultiIndicatorPlusType_AndBetweenGroups()
    {
        var indicatorA = Guid.NewGuid();
        var indicatorB = Guid.NewGuid();
        var indicatorC = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("FkIndicatorId", indicatorA.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.OR),
                Rule("FkIndicatorId", indicatorB.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.OR),
                Rule("Type", IndicatorValueTypeForesight.ToString(), groupOrder: 2, logicalOperator: LogicalOperator.OR),
                Rule("Type", IndicatorValueTypeTarget.ToString(), groupOrder: 2, logicalOperator: LogicalOperator.OR),
            });
        var ctx = CreateContext(permissions: p);

        // indicator A + type Foresight → match
        Assert.Equal("Allow", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: indicatorA, valueType: IndicatorValueTypeForesight)).Decision);

        // indicator A + type Performance → no match (type not in group 2)
        Assert.Equal("NoPermission", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: indicatorA, valueType: IndicatorValueTypePerformance)).Decision);

        // indicator C + type Foresight → no match (indicator not in group 1)
        Assert.Equal("NoPermission", _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: indicatorC, valueType: IndicatorValueTypeForesight)).Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Rules: ConditionalIndicator (join)
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void ConditionalIndicatorRule_MatchesWhenIndicatorTypeMatches()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("Type", IndicatorTypeAction.ToString(), joinEntity: "Indicator"),
            });
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(indicatorType: IndicatorTypeAction));
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ConditionalIndicatorRule_NoMatchWhenIndicatorTypeDiffers()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("Type", IndicatorTypeAction.ToString(), joinEntity: "Indicator"),
            });
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(indicatorType: IndicatorTypeIndicator));
        Assert.Equal("NoPermission", result.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Rules: Value-level (becomes condition)
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void ValueLevelRule_BecomesCondition()
    {
        // LkpShift در contextValues نیست → value-level → condition
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("LkpShift", "M"),
            });
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create, Ctx());
        Assert.Equal("Conditional", result.Decision);
        Assert.False(result.IsUnconditional);
        Assert.Contains(result.Conditions, c => c.Contains("LkpShift"));
    }

    // ═══════════════════════════════════════════════════════════
    //  Scope
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void ScopeAll_NoRestriction()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.All) });
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ScopeNone_AlwaysDenies()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.None) });
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void ScopeSelf_MatchesWhenOwnerPersonEqualsPartyId()
    {
        var partyId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Self, joinEntity: "Indicator") });
        var ctx = CreateContext(partyId: partyId, permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerPersonId: partyId));
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ScopeSelf_NoMatchWhenOwnerPersonDiffers()
    {
        var partyId = Guid.NewGuid();
        var otherPartyId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Self, joinEntity: "Indicator") });
        var ctx = CreateContext(partyId: partyId, permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerPersonId: otherPartyId));
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void ScopeUnit_MatchesWhenOwnerUnitInContext()
    {
        var unitId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Unit, joinEntity: "Indicator") });
        var ctx = CreateContext(orgUnits: new Guid?[] { unitId }, permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerUnitId: unitId));
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ScopeUnit_NoMatchWhenOwnerUnitNotInContext()
    {
        var unitId = Guid.NewGuid();
        var otherUnitId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Unit, joinEntity: "Indicator") });
        var ctx = CreateContext(orgUnits: new Guid?[] { unitId }, permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerUnitId: otherUnitId));
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void ScopeUnitAndBelow_MatchesWithDescendants()
    {
        var unitId = Guid.NewGuid();
        var childUnitId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.UnitAndBelow, joinEntity: "Indicator") });
        // Context has descendant in `OrganizationUnitIdsWithDescendants`
        var ctx = CreateContext(
            orgUnits: new Guid?[] { unitId },
            orgUnitsWithDescendants: new Guid?[] { unitId, childUnitId },
            permissions: p);

        // Record belongs to child unit → matches
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerUnitId: childUnitId));
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void ScopeAccount_MatchesWhenOwnerUserMatches()
    {
        var userId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Account, joinEntity: "Indicator") });
        var ctx = CreateContext(userId: userId, permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(ownerUserId: userId));
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void NoScope_NoRestriction()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow);
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("Allow", result.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Effective window
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void InactivePermission_NotApplied()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            isActive: false);
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void FutureEffectiveFrom_NotApplied()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            effectiveFrom: DateTime.UtcNow.AddDays(1));
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void PastExpiresAt_NotApplied()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            expiresAt: DateTime.UtcNow.AddDays(-1));
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("NoPermission", result.Decision);
    }

    [Fact]
    public void WithinEffectiveWindow_Applied()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            effectiveFrom: DateTime.UtcNow.AddDays(-1),
            expiresAt: DateTime.UtcNow.AddDays(1));
        var ctx = CreateContext(permissions: p);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());
        Assert.Equal("Allow", result.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Combined: Rules + Scope
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void RulesAndScope_BothMustMatch()
    {
        var indicatorA = Guid.NewGuid();
        var unitId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Create, PermissionEffect.Allow,
            rules: new[] { Rule("FkIndicatorId", indicatorA.ToString()) },
            scopes: new[] { Scope(ScopeType.Unit, joinEntity: "Indicator") });
        var ctx = CreateContext(orgUnits: new Guid?[] { unitId }, permissions: p);

        // Both match → Allow
        var okResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: indicatorA, ownerUnitId: unitId));
        Assert.Equal("Allow", okResult.Decision);

        // Rule match but scope doesn't → NoPermission
        var wrongUnit = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: indicatorA, ownerUnitId: Guid.NewGuid()));
        Assert.Equal("NoPermission", wrongUnit.Decision);

        // Scope match but rule doesn't → NoPermission
        var wrongIndicator = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Create,
            Ctx(indicatorId: Guid.NewGuid(), ownerUnitId: unitId));
        Assert.Equal("NoPermission", wrongIndicator.Decision);
    }

    // ═══════════════════════════════════════════════════════════
    //  Edge cases
    // ═══════════════════════════════════════════════════════════

    [Fact]
    public void RuleWithNotEqualOperator_MatchesWhenDifferent()
    {
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("Type", IndicatorValueTypeForesight.ToString(), op: ComparisonOperator.NotEqual),
            });
        var ctx = CreateContext(permissions: p);

        var perfResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(valueType: IndicatorValueTypePerformance));
        Assert.Equal("Allow", perfResult.Decision);

        var foreResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(valueType: IndicatorValueTypeForesight));
        Assert.Equal("NoPermission", foreResult.Decision);
    }

    [Fact]
    public void MultipleRulesSameGroup_AndLogicalOperator()
    {
        var indicatorA = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[]
            {
                Rule("FkIndicatorId", indicatorA.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.OR),
                Rule("Type", IndicatorValueTypeForesight.ToString(), groupOrder: 1, logicalOperator: LogicalOperator.AND),
            });
        var ctx = CreateContext(permissions: p);

        // First rule is first in group → no LogicalOperator applies to it
        // Second rule (AND) → combines with first result: FkIndicatorId=A AND Type=155
        var matchResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(indicatorId: indicatorA, valueType: IndicatorValueTypeForesight));
        Assert.Equal("Allow", matchResult.Decision);

        var noMatchResult = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read,
            Ctx(indicatorId: indicatorA, valueType: IndicatorValueTypeTarget));
        Assert.Equal("NoPermission", noMatchResult.Decision);
    }

    [Fact]
    public void AppliedPermissions_ContainsAllMatchingPermissions()
    {
        var userAllow = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow);
        var roleDeny = CreatePermission(AssigneeType.Role, PermissionAction.Read, PermissionEffect.Deny);
        var ctx = CreateContext(permissions: new[] { userAllow, roleDeny });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
        Assert.Equal(2, result.AppliedPermissions.Count);
    }

    [Fact]
    public void ScopeWithoutJoin_OnOwnerableEntity_DirectlyCheckOwner()
    {
        // در دنیای واقعی، اینجا entity خودش IOwnerableEntity است (مثلاً Indicator).
        // در AccessInquiry روی IndicatorValue، Scope همیشه JoinEntity دارد.
        // اما evaluator با contextValues کار می‌کند — پس باید کلید Owner... بدون prefix داشته باشد.
        var unitId = Guid.NewGuid();
        var p = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            scopes: new[] { Scope(ScopeType.Unit, joinEntity: null) });
        var ctx = CreateContext(orgUnits: new Guid?[] { unitId }, permissions: p);

        var values = new Dictionary<string, object?>(StringComparer.OrdinalIgnoreCase)
        {
            ["OwnerOrganizationUnitId"] = unitId,
        };
        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, values);
        Assert.Equal("Allow", result.Decision);
    }

    [Fact]
    public void MixedUnconditionalAndConditionalAllow_UnconditionalWins()
    {
        var unconditional = CreatePermission(AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow);
        var conditional = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[] { Rule("LkpShift", "M") });
        var ctx = CreateContext(permissions: new[] { unconditional, conditional });

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Allow", result.Decision);
        Assert.True(result.IsUnconditional);
    }

    [Fact]
    public void ConditionalAllow_WithoutUnconditional_ReturnsConditional()
    {
        var conditional = CreatePermission(
            AssigneeType.User, PermissionAction.Read, PermissionEffect.Allow,
            rules: new[] { Rule("LkpShift", "M") });
        var ctx = CreateContext(permissions: conditional);

        var result = _evaluator.Evaluate(ctx, ResourceKey, PermissionAction.Read, Ctx());

        Assert.Equal("Conditional", result.Decision);
        Assert.False(result.IsUnconditional);
        Assert.NotEmpty(result.Conditions);
    }
}