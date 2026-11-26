for migration:
1- startup project on host project

2- for create magration execute this command in developer PowerShell:

dotnet ef migrations add Initial_Epm -p Epm.Infrastructure -s "Epm Application"
or
Add-Migration Initial_Epm -Project Epm.Infrastructure -Context EpmDbContext -Start "Aksteel.WebApi"
Add-Migration Edit_1_Epm -Project Epm.Infrastructure -Context EpmDbContext -Start "Aksteel.WebApi"

Update-Database -Project Epm.Infrastructure -Context EpmDbContext -StartupProject Aksteel.WebApi

Remove-Migration -Project Epm.Infrastructure -Context EpmDbContext -Start "Aksteel.WebApi"

3- for update database execute this command in developer powershell or package manager console 
dotnet ef database update -p Epm.Infrastructure -s  "AkSteel Welfare Platform"
or
update-database -Project Epm.Infrastructure -Context EpmDbContext -Start "Epm Applicatin"

3- for update database execute this command in developer PowerShell:
dotnet ef database update --project Epm.Infrastructure/Epm.Infrastructure.csproj --startup-project Aksteel.WebApi/Aksteel.WebApi.csproj --context EpmDbContext
