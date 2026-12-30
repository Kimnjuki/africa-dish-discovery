param([string]$Msg, [Parameter(ValueFromRemainingArguments = $true)][string[]]$Extra)
$ErrorActionPreference = 'Continue'
cmd /c "git add -u 2>nul"
foreach ($e in $Extra) { if ($e) { cmd /c "git add -- `"$e`" 2>nul" } }
[IO.File]::WriteAllText("$PWD\tmp\msg.txt", $Msg)
cmd /c "git commit -q -F tmp/msg.txt 2>&1"
git log -1 --format='%h %s'
git show --shortstat --format= HEAD | Select -Last 1
