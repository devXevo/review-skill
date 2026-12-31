import { spawnSync } from 'node:child_process'
import { readdirSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

function probe(home, file, event) {
  const result = spawnSync(process.execPath, [file], {
    env: { ...process.env, HOME: home, USERPROFILE: home },
    input: JSON.stringify(event), encoding: 'utf8', windowsHide: true, timeout: 10000
  })
  if (result.status !== 0) throw Error('Hook failed to run: ' + file)
  return JSON.parse(result.stdout)
}

export async function verify(home) {
  const codex = join(home, '.codex', 'pr-guard', 'pre-tool.mjs')
  const plugin = join(home, '.config', 'opencode', 'plugins', 'reviewed-pr-guard', 'policy.mjs')
  const { blocked } = await import(pathToFileURL(plugin).href)
  const profiles = join(home, '.t3', 'userdata', 'providers', 'antigravity')
  const scripts = existsSync(profiles) ? readdirSync(profiles, { withFileTypes: true })
    .filter(dir => dir.isDirectory())
    .map(dir => join(profiles, dir.name, 'config', 't3-review.mjs'))
    .filter(file => existsSync(file)) : []

  // Command strings are data only. No Git operations or publication calls run here.
  for (const [command, deny] of [['git status', false], ['gh pr create', true]]) {
    const result = probe(home, codex, { hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command } })
    const decision = result.hookSpecificOutput?.permissionDecision
    if (decision !== (deny ? 'deny' : undefined)) throw Error('Codex policy mismatch')
    if (blocked('shell', command) !== deny) throw Error('OpenCode policy mismatch')
    for (const script of scripts) {
      const response = probe(home, script, {
        hookEventName: 'PreToolUse', toolCall: { name: 'run_command', args: { CommandLine: command } }
      })
      if (response.decision !== (deny ? 'deny' : undefined)) throw Error('T3 policy mismatch: ' + script)
    }
  }
  console.log('PASS: installed Codex handler, OpenCode policy and ' + scripts.length + ' T3 Antigravity profiles')
  console.log('Provider activation, hook trust and account access require separate verification.')
}
