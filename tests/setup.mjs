import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
import {install} from '../setup.mjs'
import {verify} from '../verify.mjs'

const home=fs.mkdtempSync(path.join(os.tmpdir(),'review skill test '))
const repo=path.join(home,'fixture')
const profile=path.join(home,'.t3/userdata/providers/antigravity/example/config')
const codex=path.join(home,'.codex')
const open=path.join(home,'.config/opencode')
const read=p=>fs.readFileSync(p,'utf8')
const json=p=>JSON.parse(read(path.join(p,'hooks.json')))
const env={...process.env,HOME:home,USERPROFILE:home}
function run(exe,args,input){
  const r=spawnSync(exe,args,{env,cwd:repo,input:JSON.stringify(input),encoding:'utf8',windowsHide:true,windowsVerbatimArguments:exe==='cmd.exe'})
  assert.equal(r.status,0,r.stderr||String(r.error))
  return r.stdout
}
try {
  for(const dir of [codex,open,profile,repo]) fs.mkdirSync(dir,{recursive:true})
  for(const dir of [codex,open]) fs.writeFileSync(path.join(dir,'AGENTS.md'),'Keep my instructions.\n')
  fs.writeFileSync(path.join(profile,'hooks.json'),'{"existing":{}}')
  fs.writeFileSync(path.join(codex,'hooks.json'),'{"hooks":{"PreToolUse":[{"matcher":"existing","hooks":[]}]}}')
  assert.ok(install(home)>0)
  assert.equal(read(path.join(open,'AGENTS.md')),'Keep my instructions.\n')
  install(home,true)
  assert.equal(install(home),0)
  await verify(home)
  for(const dir of [codex,open]) assert.ok(read(path.join(dir,'AGENTS.md')).startsWith('Keep my instructions.\n'))
  assert.equal(json(codex).hooks.PreToolUse[0].matcher,'existing')
  assert.ok(json(profile).existing)
  const codexCmd=json(codex).hooks.PreToolUse[1].hooks[0].command
  const t3=json(profile)['t3-pr-review']
  const shell=(cmd,input,isCodex=false)=>{
    if(process.platform!=='win32') return JSON.parse(run('/bin/sh',['-c',cmd],input))
    if(isCodex) return JSON.parse(run('powershell.exe',['-NoProfile','-Command',cmd],input))
    return JSON.parse(run('cmd.exe',['/d','/s','/c','"'+cmd+'"'],input))
  }
  const command='gh pr create'
  assert.equal(shell(codexCmd,{tool_name:'Bash',tool_input:{command}},true).hookSpecificOutput.permissionDecision,'deny')
  assert.equal(shell(t3.PreToolUse[0].hooks[0].command,{hookEventName:'PreToolUse',toolCall:{name:'run_command',args:{command}}}).decision,'deny')
  assert.match(shell(t3.SessionStart[0].command,{hookEventName:'SessionStart'}).injectSteps[0].systemMessage.systemMessage,/reviewed-pr/)
  fs.writeFileSync(path.join(repo,'package.json'),'{"scripts":{"lint":"eslint","build":"next build"}}')
  fs.writeFileSync(path.join(repo,'package-lock.json'),'{}')
  console.log(run(process.execPath,[path.resolve('tests/gate.cjs')]).trim().split('\n').at(-1))
  console.log('PASS: preview, preservation, idempotence, installed hooks')
}finally{
  fs.rmSync(home,{recursive:true,force:true})
}
