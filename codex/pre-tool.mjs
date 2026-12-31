import { readFileSync } from 'node:fs'

function deny(reason) {
  process.stdout.write(JSON.stringify({hookSpecificOutput:{
    hookEventName:"PreToolUse", permissionDecision:"deny", permissionDecisionReason:reason
  }}))
}
try {
  const {blocked,reason}=await import('./policy.mjs')
  const {tool_name:name,tool_input:args}=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
  if(!name || args==null) throw Error('Missing input')
  const tool=name.toLowerCase()
  const input=typeof args==='string'?args:args.command??args.cmd??JSON.stringify(args)
  const guardedPath=/[\\/]\.codex[\\/]+(?:pr-guard[\\/]|hooks\.json|rules[\\/]+pr-guard\.rules)/i
  const directWrite=/apply_patch|write|edit/.test(tool) || /\b(?:set-content|out-file|remove-item|move-item|copy-item|writefile|unlink)\b|>\s*["']?/i.test(input)
  if (blocked(tool,input) ||
      (/computer_use|cua_repl|browser/.test(tool) && blocked('browser', input)) ||
      (/github.*pull_request_write/.test(tool) && /create/i.test(input)) ||
      (directWrite && guardedPath.test(input))) deny(reason)
  else process.stdout.write('{}')
} catch {
  deny('PR guard could not validate the tool input. Check the global Codex hook.')
}
