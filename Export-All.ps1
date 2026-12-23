<#
.SYNOPSIS
    ابزار جامع صادرسازی ساختار و کد پروژه (بک‌اند + فرانت‌اند)
    با گزینه‌های بهینه‌سازی حجم خروجی + لیست استثنا برای فولدرها و فایل‌ها
.DESCRIPTION
    علاوه بر ۴ کار اصلی، امکان کاهش حجم خروجی برای مصرف در چت‌بات‌ها:
      - حذف using directive ها (نگه‌داشتن using statement ها)
      - حذف کامنت‌های // و /* */ (با حفظ رشته‌ها)
      - حذف فایل‌های Migration (*Designer.cs, *ModelSnapshot.cs, پوشه Migrations)
      - حذف #region / #endregion
      - استثنا کردن فولدرها (اصلاً داخلشون نمی‌رود)
      - استثنا کردن فایل‌ها (در خروجی نمی‌آیند)
.EXAMPLE
    # خروجی بهینه (پیش‌فرض) - بدون using، بدون کامنت، بدون migration
    .\Export-All.ps1 -RootPath "C:\MyProject"

.EXAMPLE
    # فولدرهای Test و OldCode کاملاً نادیده گرفته شوند
    .\Export-All.ps1 -ExcludedFolderNames "Test","OldCode"

.EXAMPLE
    # فایل‌های Program.cs و appsettings.Development.json حذف شوند
    .\Export-All.ps1 -ExcludedFileNames "Program.cs","appsettings.Development.json"

.EXAMPLE
    # با wildcard
    .\Export-All.ps1 -ExcludedFolderNames "*Test*","Legacy_*" -ExcludedFileNames "*.Designer.cs","*.g.cs"

.EXAMPLE
    # برگشت به رفتار قبلی (همه چیز شامل)
    .\Export-All.ps1 -FullOutput
#>

param(
    [string]$RootPath = "",
    [string]$ExportFolder = "exports",
    [string[]]$ExcludedFolders = @("bin","obj",".vs","node_modules","packages","TestResults","Debug","Release"),
    [switch]$SkipTree,
    [switch]$SkipAllProjects,
    [switch]$SkipPerProject,
    [switch]$SkipModules,
    [switch]$SkipFront,

    # ---------- گزینه‌های بهینه‌سازی حجم ----------
    [bool]$IncludeUsings     = $false,   # true = using ها بیان، false = حذف
    [bool]$IncludeComments   = $false,   # true = کامنت‌ها بیان، false = حذف
    [bool]$IncludeMigrations = $false,   # true = migration ها بیان، false = حذف
    [bool]$StripRegions      = $true,    # true = #region ها حذف

    # ---------- استثناهای کاربر (پیش‌فرض خالی) ----------
    [string[]]$ExcludedFolderNames = @(), # نام/الگوی فولدرهایی که اصلاً داخلشون نمیریم
    [string[]]$ExcludedFileNames   = @(), # نام/الگوی فایل‌هایی که در خروجی نمیان

    # میان‌بر برای برگشت به خروجی کامل (رفتار اسکریپت قبلی)
    [switch]$FullOutput
)

if ($FullOutput) {
    $IncludeUsings = $true; $IncludeComments = $true
    $IncludeMigrations = $true; $StripRegions = $false
}

if ([string]::IsNullOrWhiteSpace($RootPath)) { $RootPath = $PSScriptRoot }
$RootPath = $RootPath.Trim()

$ExportPath = Join-Path $RootPath $ExportFolder
if (!(Test-Path $ExportPath)) { New-Item -ItemType Directory -Path $ExportPath | Out-Null }
if ($ExcludedFolders -notcontains $ExportFolder) { $ExcludedFolders += $ExportFolder }

$TreeOutput = Join-Path $ExportPath "DirectoryTree.txt"
$script:Utf8Bom = New-Object System.Text.UTF8Encoding($true)

# =========================================================
# توابع کمکی I/O
# =========================================================
function Read-FileContent {
    param([string]$Path)
    if (-not (Test-Path $Path)) { return "" }
    try { return [System.IO.File]::ReadAllText($Path) }
    catch { Write-Warning "خواندن ناموفق: $Path"; return "" }
}

function Write-FileContent {
    param([string]$Path, [string]$Content)
    [System.IO.File]::WriteAllText($Path, $Content, $script:Utf8Bom)
}

# =========================================================
# استثناها (فولدر و فایل)
# =========================================================
function Test-IsExcludedFolderName {
    param([string]$Name)
    if ($ExcludedFolderNames.Count -eq 0) { return $false }
    foreach ($p in $ExcludedFolderNames) {
        if ($Name -like $p) { return $true }
    }
    return $false
}

# آیا مسیر داده‌شده از داخل یکی از فولدرهای استثنا رد می‌شود؟
function Test-PathContainsExcludedFolder {
    param([string]$FullPath)
    if ($ExcludedFolderNames.Count -eq 0) { return $false }
    $dir = [System.IO.Path]::GetDirectoryName($FullPath)
    if ([string]::IsNullOrEmpty($dir)) { return $false }
    $parts = $dir -split '[\\/]'
    foreach ($part in $parts) {
        foreach ($p in $ExcludedFolderNames) {
            if ($part -like $p) { return $true }
        }
    }
    return $false
}

# هم روی نام فایل (با پسوند) و هم روی مسیر کامل match می‌کند
function Test-IsExcludedFile {
    param([string]$FullPath)
    if ($ExcludedFileNames.Count -eq 0) { return $false }
    $name = [System.IO.Path]::GetFileName($FullPath)
    foreach ($p in $ExcludedFileNames) {
        if ($name    -like $p) { return $true }
        if ($FullPath -like $p) { return $true }
    }
    return $false
}

# =========================================================
# تشخیص فایل migration
# =========================================================
function Test-IsMigrationFile {
    param([string]$Path)
    if ($Path -match '\\Migrations?\\') { return $true }
    $name = [System.IO.Path]::GetFileNameWithoutExtension($Path)
    if ($name -match 'Designer$')      { return $true }
    if ($name -match 'ModelSnapshot$') { return $true }
    return $false
}

# =========================================================
# حذف کامنت‌ها (C# / JS / TS / CSS / SCSS)
# با State Machine تا رشته‌ها و URLها آسیب نبینن
# =========================================================
function Remove-CodeComments {
    param([string]$Code)
    if ([string]::IsNullOrEmpty($Code)) { return $Code }

    $sb = New-Object System.Text.StringBuilder
    $state = "Normal"
    $i = 0; $len = $Code.Length

    while ($i -lt $len) {
        $c    = $Code[$i]
        $next = if ($i + 1 -lt $len) { $Code[$i + 1] } else { [char]0 }

        switch ($state) {
            "Normal" {
                # شروع کامنت خطی - اما اگر قبلش ':' باشه احتمالاً URL هست
                if ($c -eq '/' -and $next -eq '/' -and ($i -eq 0 -or $Code[$i-1] -ne ':')) {
                    $state = "LineComment"; $i += 2; continue
                }
                if ($c -eq '/' -and $next -eq '*') {
                    $state = "BlockComment"; $i += 2; continue
                }
                if ($c -eq '@' -and $next -eq '"') {
                    [void]$sb.Append('@"'); $state = "VerbatimString"; $i += 2; continue
                }
                if ($c -eq '"') {
                    [void]$sb.Append('"'); $state = "String"; $i++; continue
                }
                if ($c -eq "'") {
                    [void]$sb.Append("'"); $state = "Char"; $i++; continue
                }
                [void]$sb.Append($c); $i++
            }
            "LineComment" {
                if ($c -eq "`n") { [void]$sb.Append($c); $state = "Normal" }
                $i++
            }
            "BlockComment" {
                if ($c -eq '*' -and $next -eq '/') { $state = "Normal"; $i += 2 }
                elseif ($c -eq "`n") { [void]$sb.Append($c); $i++ }
                else { $i++ }
            }
            "String" {
                if ($c -eq '\' -and $i + 1 -lt $len) {
                    [void]$sb.Append($c); [void]$sb.Append($next); $i += 2; continue
                }
                [void]$sb.Append($c)
                if ($c -eq '"') { $state = "Normal" }
                $i++
            }
            "VerbatimString" {
                if ($c -eq '"' -and $next -eq '"') {
                    [void]$sb.Append('""'); $i += 2; continue
                }
                [void]$sb.Append($c)
                if ($c -eq '"') { $state = "Normal" }
                $i++
            }
            "Char" {
                if ($c -eq '\' -and $i + 1 -lt $len) {
                    [void]$sb.Append($c); [void]$sb.Append($next); $i += 2; continue
                }
                [void]$sb.Append($c)
                if ($c -eq "'") { $state = "Normal" }
                $i++
            }
        }
    }

    $result = $sb.ToString()
    # چند خط خالی متوالی → یک خط خالی
    $result = [regex]::Replace($result, "(\r?\n){3,}", "`r`n`r`n")
    # خطوط خالی ابتدای فایل
    $result = [regex]::Replace($result, "^\s+", "")
    return $result
}

# =========================================================
# حذف using directive ها
# فقط دستورات using X; و using X = Y; و using static X; و global using X;
# دستورات using (var ...) و using var x = ... دست‌نخورده می‌مانند
# =========================================================
function Remove-UsingDirectives {
    param([string]$Code)
    if ([string]::IsNullOrEmpty($Code)) { return $Code }

    $lineEnd = if ($Code.Contains("`r`n")) { "`r`n" } else { "`n" }
    $lines   = $Code -split "`r?`n"

    $usingPattern = '^\s*(global\s+)?using\s+(?!\(|var\s|await\s)(static\s+)?[A-Za-z_][\w.:]*(\s*=\s*[^;]+)?\s*;\s*(//.*)?$'

    $kept = foreach ($line in $lines) {
        if ($line -notmatch $usingPattern) { $line }
    }
    return ($kept -join $lineEnd)
}

# =========================================================
# حذف #region / #endregion
# =========================================================
function Remove-RegionDirectives {
    param([string]$Code)
    if ([string]::IsNullOrEmpty($Code)) { return $Code }
    $lineEnd = if ($Code.Contains("`r`n")) { "`r`n" } else { "`n" }
    $lines   = $Code -split "`r?`n"
    $kept    = foreach ($line in $lines) {
        if ($line -notmatch '^\s*#(region|endregion)\b') { $line }
    }
    return ($kept -join $lineEnd)
}

# =========================================================
# خواندن + پردازش فایل
# =========================================================
function Get-ProcessedFileContent {
    param([string]$Path)
    $text = Read-FileContent -Path $Path
    if ([string]::IsNullOrEmpty($text)) { return "" }
    if (-not $IncludeComments) { $text = Remove-CodeComments    -Code $text }
    if (-not $IncludeUsings)   { $text = Remove-UsingDirectives -Code $text }
    if ($StripRegions)         { $text = Remove-RegionDirectives -Code $text }
    return $text
}

# =========================================================
# فیلتر فایل‌های بک‌اند
# =========================================================
function Get-ImportantFiles {
    param([string]$Path)
    $files = Get-ChildItem -Path $Path -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object {
            ($_.Extension -eq ".cs" -or
             ($_.Extension -eq ".json" -and $_.BaseName -like "appsettings*")) -and
            $_.FullName -notmatch "\\bin\\" -and
            $_.FullName -notmatch "\\obj\\" -and
            $_.FullName -notmatch "\\node_modules\\" -and
            -not (Test-PathContainsExcludedFolder -FullPath $_.FullName) -and
            -not (Test-IsExcludedFile -FullPath $_.FullName)
        }
    if (-not $IncludeMigrations) {
        $files = $files | Where-Object { -not (Test-IsMigrationFile -Path $_.FullName) }
    }
    return $files
}

# =========================================================
# فیلتر فایل‌های فرانت‌اند
# =========================================================
function Get-FrontEndFiles {
    param([string]$Path)
    $includeExt  = @(".ts",".tsx",".js",".jsx",".css",".scss",".sass",".less",".html",".json")
    $excludeNames = @("package-lock.json","pnpm-lock.yaml","yarn.lock","tsconfig.tsbuildinfo",".DS_Store")
    Get-ChildItem -Path $Path -Recurse -File -ErrorAction SilentlyContinue |
        Where-Object {
            $includeExt -contains $_.Extension.ToLower() -and
            $excludeNames -notcontains $_.Name -and
            $_.FullName -notmatch "\\node_modules\\" -and
            $_.FullName -notmatch "\\dist\\" -and
            $_.FullName -notmatch "\\build\\" -and
            -not (Test-PathContainsExcludedFolder -FullPath $_.FullName) -and
            -not (Test-IsExcludedFile -FullPath $_.FullName)
        }
}

# =========================================================
# درخت
# =========================================================
function Add-TreeLines {
    param([string]$Path, [string]$Prefix, [System.Text.StringBuilder]$Sb)
    # فولدرها: هم ExcludedFolders ثابت، هم ExcludedFolderNames کاربر
    $folders = @(Get-ChildItem -Path $Path -Directory -ErrorAction SilentlyContinue |
        Where-Object {
            $ExcludedFolders -notcontains $_.Name -and
            -not (Test-IsExcludedFolderName -Name $_.Name)
        } | Sort-Object Name)
    # فایل‌ها: ExcludedFileNames کاربر
    $files = @(Get-ChildItem -Path $Path -File -ErrorAction SilentlyContinue |
        Where-Object { -not (Test-IsExcludedFile -FullPath $_.FullName) } |
        Sort-Object Name)
    $all = @($folders) + @($files)
    $count = $all.Count
    for ($i = 0; $i -lt $count; $i++) {
        $item   = $all[$i]
        $isLast = ($i -eq $count - 1)
        $branch = if ($isLast) { "└── " } else { "├── " }
        [void]$Sb.AppendLine("$Prefix$branch$($item.Name)")
        if ($item.PSIsContainer) {
            $newPrefix = $Prefix + $(if ($isLast) { "    " } else { "│   " })
            Add-TreeLines -Path $item.FullName -Prefix $newPrefix -Sb $Sb
        }
    }
}

# =========================================================
# ساخت بلوک محتوا
# =========================================================
function Build-ContentBlock {
    param([object[]]$Files, [string]$HeaderLine = "", [string]$BasePath = "")
    $sb = New-Object System.Text.StringBuilder
    if ($HeaderLine) {
        [void]$sb.AppendLine($HeaderLine)
        [void]$sb.AppendLine()
    }
    foreach ($f in $Files) {
        $text = Get-ProcessedFileContent -Path $f.FullName
        if ([string]::IsNullOrWhiteSpace($text)) { continue }   # فایل خالی بعد از پردازش → رد
        $displayPath = if ($BasePath) { $f.FullName.Substring($BasePath.Length).TrimStart('\','/') } else { $f.FullName }
        [void]$sb.AppendLine("//// FILE: $displayPath")
        [void]$sb.Append($text)
        if (-not $text.EndsWith("`n")) { [void]$sb.AppendLine() }
        [void]$sb.AppendLine()
    }
    return $sb.ToString()
}

# =========================================================
# 1) درخت
# =========================================================
if (-not $SkipTree) {
    $sb = New-Object System.Text.StringBuilder
    $rootName = Split-Path $RootPath -Leaf
    if ([string]::IsNullOrEmpty($rootName)) { $rootName = $RootPath }
    [void]$sb.AppendLine($rootName)
    Add-TreeLines -Path $RootPath -Prefix "" -Sb $sb
    Write-FileContent -Path $TreeOutput -Content $sb.ToString()
    Write-Host "[OK] Directory tree saved: $TreeOutput"
}

# لیست پروژه‌های بک‌اند (با احترام به هر دو نوع استثنای فولدر)
$projects = @(Get-ChildItem -Path $RootPath -Directory -ErrorAction SilentlyContinue |
    Where-Object {
        $_.Name -ne $ExportFolder -and
        $ExcludedFolders -notcontains $_.Name -and
        -not (Test-IsExcludedFolderName -Name $_.Name)
    })

# =========================================================
# 2) AllProjects.cs
# =========================================================
if (-not $SkipAllProjects) {
    $outFile = Join-Path $ExportPath "AllProjects.cs"
    $sb = New-Object System.Text.StringBuilder
    foreach ($proj in $projects) {
        [void]$sb.AppendLine("//// PROJECT: $($proj.Name)")
        [void]$sb.AppendLine()
        $files = @(Get-ImportantFiles -Path $proj.FullName | Sort-Object FullName)
        foreach ($f in $files) {
            $text = Get-ProcessedFileContent -Path $f.FullName
            if ([string]::IsNullOrWhiteSpace($text)) { continue }
            [void]$sb.AppendLine("//// FILE: $($f.FullName)")
            [void]$sb.Append($text)
            if (-not $text.EndsWith("`n")) { [void]$sb.AppendLine() }
            [void]$sb.AppendLine()
        }
    }
    Write-FileContent -Path $outFile -Content $sb.ToString()
    Write-Host "[OK] All projects merged: $outFile"
}

# =========================================================
# 3) هر پروژه جداگانه
# =========================================================
if (-not $SkipPerProject) {
    foreach ($proj in $projects) {
        $outFile = Join-Path $ExportPath "$($proj.Name).cs"
        $files   = @(Get-ImportantFiles -Path $proj.FullName | Sort-Object FullName)
        $content = Build-ContentBlock -Files $files -HeaderLine "//// PROJECT: $($proj.Name)"
        Write-FileContent -Path $outFile -Content $content
        Write-Host "[OK] $($proj.Name) exported: $outFile"
    }
}

# =========================================================
# 4) ماژول‌های بک‌اند
# =========================================================
if (-not $SkipModules) {
    $modules = $projects | ForEach-Object {
        [PSCustomObject]@{
            Base = $_.Name.Split('.')[0]
            Name = $_.Name
            Path = $_.FullName
        }
    } | Group-Object Base

    foreach ($group in $modules) {
        $moduleName = $group.Name
        $outFile    = Join-Path $ExportPath "$moduleName.cs"
        $sb         = New-Object System.Text.StringBuilder
        foreach ($proj in $group.Group) {
            [void]$sb.AppendLine("//// PROJECT: $($proj.Name)")
            [void]$sb.AppendLine()
            $files = @(Get-ImportantFiles -Path $proj.Path | Sort-Object FullName)
            foreach ($f in $files) {
                $text = Get-ProcessedFileContent -Path $f.FullName
                if ([string]::IsNullOrWhiteSpace($text)) { continue }
                [void]$sb.AppendLine("//// FILE: $($f.FullName)")
                [void]$sb.Append($text)
                if (-not $text.EndsWith("`n")) { [void]$sb.AppendLine() }
                [void]$sb.AppendLine()
            }
        }
        Write-FileContent -Path $outFile -Content $sb.ToString()
        Write-Host "[OK] Backend module $moduleName exported: $outFile"
    }
}

# =========================================================
# 5) ماژول‌های فرانت‌اند
# =========================================================
if (-not $SkipFront) {
    $frontModulesPath = Join-Path $RootPath "FrontEnd\src\modules"
    if (Test-Path $frontModulesPath) {
        $frontModules = @(Get-ChildItem -Path $frontModulesPath -Directory -ErrorAction SilentlyContinue |
            Where-Object { -not (Test-IsExcludedFolderName -Name $_.Name) })
        foreach ($mod in $frontModules) {
            $moduleName = $mod.Name
            $outFile    = Join-Path $ExportPath "$moduleName.Front.txt"
            $files      = @(Get-FrontEndFiles -Path $mod.FullName | Sort-Object FullName)
            $content    = Build-ContentBlock `
                            -Files $files `
                            -HeaderLine "//// FRONTEND MODULE: $moduleName" `
                            -BasePath $mod.FullName
            Write-FileContent -Path $outFile -Content $content
            Write-Host "[OK] Frontend module $moduleName exported: $outFile"
        }
    } else {
        Write-Host "[SKIP] FrontEnd/src/modules not found: $frontModulesPath"
    }
}

Write-Host ""
Write-Host "Done. Output folder: $ExportPath"