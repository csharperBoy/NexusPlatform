namespace Template.Presentation.Attributes;

[AttributeUsage(AttributeTargets.Class, Inherited = false, AllowMultiple = false)]
public sealed class ResourceKeyAttribute : Attribute
{
    public string Key { get; }
    public ResourceKeyAttribute(string key) => Key = key;
}