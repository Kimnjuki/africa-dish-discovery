param([string]$Task)
$d = "tmp\checks\$Task"
New-Item -ItemType Directory -Force $d | Out-Null
$res = @()
$env:NODE_OPTIONS = "--require=./tmp/fs-retry.cjs"
foreach ($s in 'lint','typecheck','test:schema','build','seo:audit') {
  $f = "$d\" + ($s -replace ':','-') + ".log"
  cmd /c "npm run --silent $s > $f 2>&1"
  $code = $LASTEXITCODE
  $extra = ""
  if ($s -eq 'lint') { $extra = (Select-String -Path $f -Pattern 'problems' | Select -Last 1).Line }
  if ($s -eq 'typecheck') { $extra = "" + (Select-String -Path $f -Pattern 'error TS').Count + " errors" }
  if ($s -eq 'test:schema') { $extra = (Select-String -Path $f -Pattern 'Result:' | Select -Last 1).Line }
  $res += "$s=$code $extra"
}
$line = "$Task | " + ($res -join ' | ')
Add-Content tmp\checks\summary.txt $line
$line
Get-Content "$d\seo-audit.log"
Add-Content tmp\checks\summary.txt ((Get-Content "$d\seo-audit.log") -join "`n")
Select-String -Path "$d\build.log" -Pattern 'failed|Error|error:' | Select -First 8 | % Line
Get-Content "$d\build.log" -Tail 4
Compare-Object (Select-String -Path tmp\tc.log -Pattern 'error TS' | % { $_.Line -replace '\(\d+,\d+\)','' }) (Select-String -Path "$d\typecheck.log" -Pattern 'error TS' | % { $_.Line -replace '\(\d+,\d+\)','' }) | % { "$($_.SideIndicator) $($_.InputObject)" }
Select-String -Path "$d\lint.log" -Pattern '\serror\s' -Context 3,0 | % { $_.ToString() }
