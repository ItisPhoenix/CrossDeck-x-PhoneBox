#Requires -Version 7.0
[CmdletBinding()]
param([switch]$Publish)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$repo = 'ItisPhoenix/CrossDeck-X-PhoneBox'
$upstream = 'ersinkoc/phonebox'
$tag = gh release view --repo $upstream --json tagName --jq .tagName
if ($tag -notmatch '^v\d+\.\d+\.\d+$') { throw "Unexpected upstream tag: $tag" }
$v = $tag.Substring(1)
$latest = gh release view --repo $repo --json tagName --jq .tagName
if ($latest -notmatch '^\d+\.\d+\.\d+(\.\d+)?$') { throw 'Unexpected fork release version' }
Write-Host "Upstream=$v Fork=$latest"
if ([version]$v -le [version]$latest) { Write-Host 'Already current; no changes.'; return }
if (-not $Publish) { Write-Host 'New upstream release available. Run with -Publish after reviewing release notes.'; return }
$enabled = gh api "repos/$repo/actions/permissions" --jq .enabled
if ($enabled -ne 'false') { throw 'Disable repository Actions before publishing (zero-CI policy)' }
$work = Join-Path ([IO.Path]::GetTempPath()) ("crossdeck-phonebox-release-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
git clone --single-branch --branch main "https://github.com/$repo.git" (Join-Path $work 'source')
Push-Location (Join-Path $work 'source')
try {
    $base = git rev-parse HEAD
    git config user.name ItisPhoenix
    git config user.email 112632178+ItisPhoenix@users.noreply.github.com
    git fetch --no-tags "https://github.com/$upstream.git" "refs/tags/$tag"
    $upstreamCommit = git rev-parse 'FETCH_HEAD^{commit}'
    git merge --no-edit -m "Merge upstream $tag [skip ci]" $upstreamCommit
    $project = 'agent/PhoneBox.Agent/PhoneBox.Agent.csproj'
    if (([xml](Get-Content $project -Raw)).Project.PropertyGroup.Version -notcontains $v) { throw 'Version mismatch' }
    $tfm = 'net10.0-windows10.0.19041.0'
    dotnet test agent/PhoneBox.Agent.Tests -c Release --nologo
    dotnet restore $project "-p:TargetFrameworks=$tfm" "-p:TargetFramework=$tfm" -r win-x64 -p:SelfContained=true -p:PublishSingleFile=true --nologo
    $out = Join-Path $work 'out'
    $dist = Join-Path $work 'dist'
    dotnet publish $project -c Release -f $tfm "-p:TargetFrameworks=$tfm" -r win-x64 --self-contained true -p:PublishSingleFile=true --no-restore -o $out --nologo
    New-Item -ItemType Directory -Path $dist | Out-Null
    Compress-Archive -Path "$out/*" -DestinationPath "$dist/PhoneBoxAgent-$v-win-x64.zip"
    gh release download $tag --repo $upstream --pattern "PhoneBox-$v.apk" --pattern "SHA256SUMS-$v.txt" --dir $dist
    $name = "PhoneBox-$v.apk"
    $lines = @(Get-Content "$dist/SHA256SUMS-$v.txt" | Where-Object { $_ -match "^([0-9a-fA-F]{64})\s+\*?$([regex]::Escape($name))$" })
    if ($lines.Count -ne 1 -or (Get-FileHash "$dist/$name").Hash -ine ($lines[0] -split '\s+')[0]) { throw 'Upstream APK checksum verification failed' }
    Get-ChildItem $dist -File | Where-Object Name -ne "SHA256SUMS-$v.txt" | ForEach-Object { "$((Get-FileHash $_.FullName).Hash.ToLowerInvariant())  $($_.Name)" } | Set-Content "$dist/SHA256SUMS-$v.txt" -Encoding ascii
    git fetch origin main
    if ((git rev-parse origin/main) -ne $base) { throw 'Fork main moved during build; do not publish' }
    if ((git status --porcelain --untracked-files=no)) { throw 'Tracked build files changed; review before publishing' }
    git push origin HEAD:refs/heads/main
    $commit = git rev-parse HEAD
    $files = @(Get-ChildItem $dist -File | Select-Object -ExpandProperty FullName)
    gh release create $v @files --repo $repo --target $commit --title "CrossDeck X PhoneBox $v" --notes "Local tested Windows x64 build, unsigned Windows executable, unchanged upstream-signed Android APK. Upstream $tag. Source: $commit." --draft
    gh release edit $v --repo $repo --draft=false --latest
    Write-Host "Published $v; local build and evidence retained at $work"
} finally { Pop-Location }
