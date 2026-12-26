param([string]$Destination = (Join-Path $PSScriptRoot 'builds'))
$ErrorActionPreference = 'Stop'
$files = 'LICENSE','BLOOD-LICENSE.txt','account.html','account.js','profile.js','dashboard.js','worker.js','rank.wasm','icons/merge-16.png','icons/merge-32.png','icons/merge-48.png','icons/merge-128.png'
Add-Type -AssemblyName System.IO.Compression.FileSystem
[void][IO.Directory]::CreateDirectory($Destination)
foreach ($target in 'chromium','firefox','safari') {
  $manifest = Get-Content (Join-Path $PSScriptRoot 'manifest.json') -Raw | ConvertFrom-Json
  if ($target -ne 'chromium') {
    $manifest.PSObject.Properties.Remove('minimum_chrome_version')
    $manifest.background = @{scripts=@('worker.js')}
  }
  if ($target -eq 'firefox') {
    $manifest | Add-Member -NotePropertyName browser_specific_settings -NotePropertyValue @{
      gecko=@{id='contributed-to-github@ineedhelpseriously.github.io';strict_min_version='142.0'
        data_collection_permissions=@{required=@('browsingActivity','authenticationInfo')}}
    }
  }
  if ($target -eq 'safari') {
    $manifest.permissions=@('storage','alarms')
  }
  $dest=Join-Path $Destination "Contributed-to-GitHub-$target.zip"
  $temp=[IO.Path]::GetTempFileName()
  $zip=[IO.Compression.ZipFile]::Open($temp,'Update')
  try {
    $entry=$zip.CreateEntry('manifest.json')
    $writer=[IO.StreamWriter]::new($entry.Open(),[Text.UTF8Encoding]::new($false))
    try { $writer.WriteLine(($manifest | ConvertTo-Json -Depth 20)) } finally { $writer.Dispose() }
    foreach($name in $files) {
      [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,(Join-Path $PSScriptRoot $name),$name)
    }
  } finally { $zip.Dispose() }
  Move-Item -LiteralPath $temp -Destination $dest -Force
  $unpacked=Join-Path $Destination $target
  [IO.Compression.ZipFile]::ExtractToDirectory($dest,$unpacked,$true)
  Write-Output $unpacked
}
