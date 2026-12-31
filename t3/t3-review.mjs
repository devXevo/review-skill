import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const root=join(homedir(),'.codex')
const deny=reason=>({decision:'deny',reason})
function instructions(){
  const rules=readFileSync(join(root,'pr-guard','PR.md'),'utf8')
  const start=rules.indexOf('## Pull requests across all projects')
  const end=rules.indexOf('## Mandatory Codex pull request workflow')
  if(start<0 || end<start) throw Error('Missing PR rules')
  return rules.slice(start,end).trim()+'\n'+
    'For T3 Code PR requests read the coderabbit-review skill at '+join(root,'skills','coderabbit-review','SKILL.md')+
    ' and follow its pre-review safety checks. Use only the command below for final review and publication. Never use T3 PR actions, direct API, browser, other tools or disable this guard. Confirm the repository and npm scripts are trusted, inspect the full committed diff for secrets, run additional required project checks, and push the exact requested feature branch to origin. From the clean repository root run this PowerShell command with the actual requested branch, title and description. It runs the supported npm checks and the full committed review, then immediately publishes to GitHub development only on success. Do not duplicate a clean review. After valid fixes commit, push and rerun the gate. If blocked stop and report. Never merge.\n'+
    'node "$HOME/.codex/pr-guard/reviewed-pr.cjs" "feature/branch" "Title" "Description"'
}
async function handle(event){
  if(event.hookEventName==='SessionStart') return {injectSteps:[{systemMessage:{systemMessage:instructions()}}]}
  const {blocked,reason}=await import(pathToFileURL(join(root,'pr-guard','policy.mjs')).href)
  const {name,args}=event.toolCall
  const input=JSON.stringify(args??{})
  if(blocked(name,args) || (/browser|computer_use|click/i.test(name)&&blocked('browser',input)) ||
     /github.*pull_request_write/i.test(name)&&/create/i.test(input) ||
     /(?:write|replace|patch|edit)/i.test(name)&&/reviewed-pr\.cjs|t3-review\.mjs|hooks\.json|pr-guard[\\/]/i.test(input))
    return deny(reason+' Use the Codex publisher under ~/.codex/pr-guard/ for T3 Code.')
  return {}
}
try {
  const event=JSON.parse(readFileSync(0,'utf8').replace(/^\uFEFF/,''))
  process.stdout.write(JSON.stringify(await handle(event)))
} catch {
  process.stdout.write(JSON.stringify(deny('T3 PR guard could not validate the request. Check the provider hook.')))
}
