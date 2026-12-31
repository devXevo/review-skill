# Exercise the Windows host commands in a fresh profile with spaces in the path.
$ErrorActionPreference='Stop'
$root=Join-Path ([IO.Path]::GetTempPath()) ("review skill " + [guid]::NewGuid())
$env:USERPROFILE=$root
$env:HOME=$root
$env:CODEX_HOME=Join-Path $root '.codex'
$env:T3CODE_HOME=Join-Path $root '.t3'
$env:OPENCODE_CONFIG_DIR=Join-Path $root '.config/opencode'
$env:XDG_CONFIG_HOME=Join-Path $root '.config'
$profileDir=Join-Path $env:T3CODE_HOME 'userdata/providers/antigravity/example/config'
foreach($dir in $profileDir,$env:CODEX_HOME,$env:OPENCODE_CONFIG_DIR){
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
Set-Content "$env:CODEX_HOME/AGENTS.md" 'Keep this instruction.'
Set-Content "$env:CODEX_HOME/hooks.json" '{"hooks":{"PreToolUse":[{"matcher":"existing","hooks":[]}]}}'
Set-Content "$profileDir/hooks.json" '{"existing":{}}'
$binary=Join-Path (Get-Location) 'guard/review-guard.exe'
& $binary preview | Out-Null
if($LASTEXITCODE -or (Test-Path "$root/.review-skill")){throw 'Preview wrote files or failed'}
& $binary setup | Select-Object -Last 5
if($LASTEXITCODE){throw 'Install failed'}
& $binary check
if($LASTEXITCODE){throw 'Repeat verification failed'}

$codex=Get-Content "$env:CODEX_HOME/hooks.json" -Raw | ConvertFrom-Json
$t3=Get-Content "$profileDir/hooks.json" -Raw | ConvertFrom-Json
if($codex.hooks.PreToolUse[0].matcher -ne "existing" -or !$t3.existing -or !(Select-String -Path "$env:CODEX_HOME/AGENTS.md" -SimpleMatch 'Keep this instruction.')){
    throw "Original settings lost"
}
$cmd=$codex.hooks.PreToolUse[-1].hooks[0].command
$t3cmd=$t3.'t3-pr-review'.PreToolUse[0].hooks[0].command
foreach($tool in 'read','github_create_pull_request'){
    $c=@{tool_name=$tool;tool_input=@{}} | ConvertTo-Json -Compress | powershell.exe -NoProfile -Command $cmd | ConvertFrom-Json
    $t=@{hookEventName='PreToolUse';toolCall=@{name=$tool;args=@{}}} | ConvertTo-Json -Depth 5 -Compress | cmd.exe /d /s /c $t3cmd | ConvertFrom-Json
    $expected=($tool -ne 'read')
    if(!$c -or !$t -or ($expected -ne ($c.hookSpecificOutput.permissionDecision -eq 'deny')) -or ($expected -ne ($t.decision -eq 'deny'))){
        throw "Unexpected provider decision for $tool"
    }
    "PASS registered Codex and T3 commands for $tool"
}
$start='{"hookEventName":"SessionStart"}' | cmd.exe /d /s /c $t3cmd | ConvertFrom-Json
if ($start.injectSteps[0].systemMessage.systemMessage -notmatch 'review-guard.exe'){throw 'Missing T3 rules'}
$plugin=Join-Path $env:OPENCODE_CONFIG_DIR 'plugins/reviewed-pr-guard/index.ts'
if((Get-FileHash $plugin).Hash -ne (Get-FileHash 'opencode/index.ts').Hash){throw 'OpenCode plugin mismatch'}
'PASS T3 session and OpenCode adapter installation'
