'use strict'
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {spawnSync} = require('node:child_process')
function requirePass(ok, msg) { if (!ok) throw Error(msg) }
function run(exe,args,input) {
  const p = spawnSync(exe,args,{encoding:'utf8',input,windowsHide:true,maxBuffer:32*1024*1024,
    timeout:1800000,env:{...process.env,GIT_TERMINAL_PROMPT:'0',CI:'true'}})
  if(p.status !== 0 && !input) process.stderr.write((p.stdout||'').slice(-3500)+(p.stderr||'').slice(-1500))
  requirePass(p.status===0, path.basename(exe)+' failed or timed out')
  return p.stdout.trim()
}
function validateReview(out, files) {
  const events = out.split(/\r?\n/).filter(s=>s.trim()&&!s.startsWith('Tip: ')).map(s=>JSON.parse(s))
  const result=events.at(-1)
  requirePass(result?.type==='complete' && result.status==='review_completed' &&
    result.outcome==='completed' && result.findings===0 &&
    !events.some(e=>/error|skip|finding|warning/i.test(e.type)||e.skippedFiles?.length||e.warnings?.length),
    'CodeRabbit must complete without findings, errors or skips')
  const seen = new Set((result.reviewedFiles||[]).map(s=>s.replaceAll('\\','/')))
  requirePass(files.length && files.every(f=>seen.has(f)), 'CodeRabbit coverage incomplete or diff empty')
}
function checks(scripts) {
  const names=['lint','typecheck','type-check','type:check','check','test','test:ci','test:integration','test:e2e','build']
  const found=names.filter(n=>Object.hasOwn(scripts,n))
  requirePass(found.length,'No supported project checks. Configure checks before opening a PR.')
  return found
}
async function gate([branch,title,body,...extra], exec=run, publish=github) {
  requirePass(branch && !/^(main|development|HEAD)$/i.test(branch) && !branch.startsWith('-') &&
    title?.trim() && body?.trim() && !extra.length,'Expected feature-branch, title and body')
  const git=(...args)=>exec('git',args)
  requirePass(!git('rev-parse','--show-prefix'),'Run from repository root')
  const current=()=>git('branch','--show-current')
  requirePass(current()===branch,'Wrong source branch')
  const head=git('rev-parse','HEAD')
  const url=git('remote','get-url','origin')
  const repo=/^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(url)?.[1]
  requirePass(repo && !repo.split('/').some(s=>/^\.{1,2}$/.test(s)), 'Expected GitHub origin')
  function snapshot(){
    requirePass(current()===branch && git('rev-parse','HEAD')===head && !git('status','--porcelain') &&
      git('remote','get-url','origin')===url,'Branch, remote or working tree changed')
    git('fetch','--no-tags','origin','development')
    const tip=git('rev-parse','FETCH_HEAD')
    const ref='refs/heads/'+branch
    requirePass(git('ls-remote','--refs','origin',ref)===head+'\t'+ref,'Push the exact source commit before publication')
    return tip
  }
  const tip=snapshot()
  const base=git('merge-base','HEAD',tip)
  git('diff','--check',base,'HEAD')
  const files=git('diff','--name-only','-z',base,'HEAD').split('\0').filter(Boolean)
  requirePass(files.length,'Empty PR')
  const scripts=JSON.parse(fs.readFileSync('package.json','utf8')).scripts||{}
  const tasks=checks(scripts)
  requirePass(fs.existsSync('package-lock.json') && !['pnpm-lock.yaml','yarn.lock','bun.lock','bun.lockb'].some(f=>fs.existsSync(f)), 'No supported npm configuration')
  for(const task of tasks){
    console.log('Checking npm run '+task)
    if(process.platform==='win32'){
      exec(process.execPath,[path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),'run',task])
    } else exec('npm',['run',task])
  }
  requirePass(snapshot()===tip,'Development changed during checks')
  const cli=process.platform==='win32'
    ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(),'AppData','Local'),'Programs','coderabbit','coderabbit.exe')
    : path.join(os.homedir(),'.local','bin','coderabbit')
  requirePass(JSON.parse(exec(cli,['auth','status','--agent'])).authenticated===true,'CodeRabbit not authenticated')
  console.log('Reviewing',head,'against',base)
  const output=exec(cli,['review','--agent','--committed','--base-commit',base])
  console.log(output)
  validateReview(output,files)
  requirePass(snapshot()===tip,'Development changed during review')
  return publish(repo,{head:branch,base:'development',title,body},head,tip)
}
async function github(repo,payload,head,tip) {
  const auth=run('git',['credential','fill'],'protocol=https\nhost=github.com\npath='+repo+'\n\n')
  const token=auth.match(/^password=([^\r\n]+)$/m)?.[1]
  requirePass(token,'No GitHub credentials')
  async function api(route,data){
    const response=await fetch('https://api.github.com/repos/'+repo+route,{
      redirect:'error',signal:AbortSignal.timeout(30000),
      headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','Content-Type':'application/json'},
      method:data?'POST':'GET',body:data?JSON.stringify(data):undefined})
    requirePass(response.ok,'GitHub '+route+' failed with HTTP '+response.status)
    return response.json()
  }
  async function verify(ref,sha){
    const info=await api('/git/ref/heads/'+ref.split('/').map(encodeURIComponent).join('/'))
    requirePass(info.object?.sha===sha,'GitHub branch changed')
  }
  await Promise.all([verify(payload.head,head),verify('development',tip)])
  const pr=await api('/pulls',payload)
  console.log(pr.html_url)
  requirePass(pr.head.sha===head && pr.base.sha===tip,'PR exists, branch moved during creation. Recheck immediately.')
}
module.exports={gate,validateReview,checks}
if(require.main===module) gate(process.argv.slice(2)).catch(e=>{console.error('PR gate stopped:',e.message);process.exitCode=1})
