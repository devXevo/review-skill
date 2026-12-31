import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'
import { verify } from './verify.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const read = p => fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '')
const source = p => read(path.join(root,p))
const existing = p => fs.existsSync(p) ? read(p) : ''
const normalized = s => s.replace(/\r\n/g,'\n').trimEnd()
const quote = p => {
  const text = p.replaceAll('\\','/')
  if (/["$%\x60!\r\n]/.test(text)) throw Error('Unsupported shell path '+p)
  return '"'+text+'"'
}

export function install(home, apply=false) {
  const t3Home=path.join(home,'.t3')
  const changes = new Map()
  const codex = path.join(home,'.codex')
  const open = path.join(home,'.config','opencode')
  const guard = path.join(codex,'pr-guard')
  const plugin = path.join(open,'plugins','reviewed-pr-guard')
  const pending = []
  function plan(file,content,merge=false) {
    for(let p=file; p!==path.dirname(p); p=path.dirname(p)){
      if(fs.lstatSync(p,{throwIfNoEntry:false})?.isSymbolicLink()) throw Error('Refusing linked path '+p)
    }
    const old = existing(file)
    if(normalized(old)===normalized(content)) return
    if(old && !merge) throw Error('Existing file differs. Review it before installing: '+file)
    changes.set(file,{old,content})
  }
  function copy(from,to) { plan(to,source(from)) }
  function json(file,modify) {
    const old=existing(file)
    const obj=JSON.parse(old || '{}')
    if(!obj || typeof obj!=='object' || Array.isArray(obj)) throw Error('Expected object in '+file)
    if(modify(obj)) plan(file,JSON.stringify(obj,null,2)+'\n',true)
  }
  for(const [name,dir] of [['codex',codex],['opencode',open]]){
    const rules=source(name+'/PR.md').trim()
    const file=path.join(dir,'AGENTS.md')
    const old=existing(file)
    if(!normalized(old).includes(normalized(rules))){
      plan(file,old+(old?'\n\n':'')+rules+'\n',true)
    }
    for(const rel of ['SKILL.md',...fs.readdirSync(path.join(root,'coderabbit-review/references')).map(f=>'references/'+f)]){
      copy('coderabbit-review/'+rel,path.join(dir,'skills','coderabbit-review',rel))
    }
  }
  for(const dir of [guard,open]) copy('reviewed-pr.cjs',path.join(dir,'reviewed-pr.cjs'))
  for(const dir of [guard,plugin]) copy('policy.mjs',path.join(dir,'policy.mjs'))
  copy('opencode/index.ts',path.join(plugin,'index.ts'))
  copy('codex/pre-tool.mjs',path.join(guard,'pre-tool.mjs'))
  copy('codex/PR.md',path.join(guard,'PR.md'))
  copy('codex/pr-guard.rules',path.join(codex,'rules','pr-guard.rules'))
  const node = quote(process.execPath)
  json(path.join(codex,'hooks.json'), obj=>{
    obj.hooks ??= {}
    const hooks=obj.hooks.PreToolUse ??= []
    const command=(process.platform==='win32'?'& ':'')+node+' '+quote(path.join(guard,'pre-tool.mjs'))
    const previous=hooks.find(group=>group.hooks?.some(h=>/pr-guard[\\/]pre-tool\.mjs/.test(h.command||'')))
    if(previous){
      if(previous.matcher!=='.*' || !previous.hooks.some(h=>h.command===command)) throw Error('Existing Codex guard needs manual comparison')
      return false
    }
    hooks.push({matcher:'.*',hooks:[{type:'command',command,timeout:10,statusMessage:'Checking PR policy'}]})
    return true
  })
  const profiles=path.join(t3Home,'userdata','providers','antigravity')
  const dirs=fs.existsSync(profiles)?fs.readdirSync(profiles,{withFileTypes:true}).filter(d=>d.isDirectory()&&fs.existsSync(path.join(profiles,d.name,'config'))):[]
  if(!dirs.length) pending.push('T3 Antigravity profile absent. If needed, initialize it in T3 and rerun setup.')
  for(const d of dirs){
    const dir=path.join(profiles,d.name,'config')
    const script=path.join(dir,'t3-review.mjs')
    copy('t3/t3-review.mjs',script)
    json(path.join(dir,'hooks.json'),obj=>{
      const command=(process.platform==='win32'?'call ':'')+node+' '+quote(script)
      const hook={type:'command',command,timeout:10}
      const entry={SessionStart:[hook],PreToolUse:[{matcher:'.*',hooks:[hook]}]}
      if(Object.hasOwn(obj,'t3-pr-review')){
        if(JSON.stringify(obj['t3-pr-review'])!==JSON.stringify(entry)) throw Error('Existing T3 guard differs')
        return false
      }
      obj['t3-pr-review']=entry
      return true
    })
  }
  const backup=path.join(home,'.review-skill-backups',String(Date.now()))
  for(const [file,{old,content}] of changes){
    console.log(apply?'Install':'Would install',file)
    if(!apply) continue
    if(existing(file)!==old) throw Error('File changed during installation: '+file)
    if(fs.existsSync(file)){
      const dest=path.join(backup,path.relative(home,file))
      fs.mkdirSync(path.dirname(dest),{recursive:true,mode:0o700})
      fs.copyFileSync(file,dest,fs.constants.COPYFILE_EXCL)
      console.log('Backup',dest)
    }
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,content,{mode:0o600})
  }
  for(const message of pending) console.warn(message)
  return changes.size
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const mode=process.argv[2] || '--preview'
  if(!['--preview','--apply','--check','--auto'].includes(mode)||process.argv.length>3) throw Error('Usage: node setup.mjs [--preview|--apply|--check|--auto]')
  const home=os.homedir()
  for(const [key,expected] of Object.entries({CODEX_HOME:path.join(home,'.codex'),OPENCODE_CONFIG_DIR:path.join(home,'.config/opencode'),XDG_CONFIG_HOME:path.join(home,'.config'),T3CODE_HOME:path.join(home,'.t3')})){
    if(process.env[key] && path.resolve(process.env[key])!==path.resolve(expected)) throw Error('Custom '+key+' detected. Review paths before installing.')
  }
  if(mode==='--auto'){
    if(Number(process.versions.node.split('.')[0]) < 22) throw Error('Node 22 or later is required')
    execFileSync(process.execPath,['tests/setup.mjs'],{cwd:root,stdio:'inherit'})
    install(home,false)
    const count=install(home,true)
    if(install(home,false)!==0) throw Error('Installation differs from the planned files')
    await verify(home)
    console.log(count,'files changed. Review the Codex hook in /hooks and restart provider sessions.')
  } else {
    const count=install(home,mode==='--apply')
    if(mode==='--check' && count) process.exitCode=1
    console.log(count,'file changes. Review the Codex hook in /hooks and restart provider sessions.')
  }
}
