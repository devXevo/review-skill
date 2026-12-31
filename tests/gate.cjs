const {gate,checks}=require('../reviewed-pr.cjs')
const assert=require('node:assert/strict')
async function test(){
const {blocked}=await import('../policy.mjs')
for(const [tool,text] of [['shell','gh pr create'],['shell','gh api repos/a/b/pulls -f title=x'],['shell','Invoke-RestMethod -Method Post https://api.github.com/repos/a/b/pulls'],['github_create_pull_request',''],['shell','git push -o merge_request.create'],['browser_click','Create pull request']]) assert.ok(blocked(tool,text),text)
for(const text of ['gh pr list','git status','node reviewed-pr.cjs feature/test title body','gh pr checks'])assert.ok(!blocked('shell',text))
assert.throws(()=>checks({dev:'x'}))
assert.deepEqual(checks({lint:'x',test:'x',build:'x',typecheck:'x'}),['lint','typecheck','test','build'])
for(const failure of ['lint','build','dirty','skipped','finding','missing','auth','stale','moved','badjson','clean']){
 let posted=0,fetches=0,reviewed=0
 function fake(exe,args) {
 if(exe===process.execPath||exe==='npm'){if(args.at(-1)===failure)throw Error(failure);return ''}
 if(exe!=='git'){
 if(args[0]==='auth')return JSON.stringify({authenticated:failure!=='auth'})
 reviewed++
 assert.deepEqual(args,['review','--agent','--committed','--base-commit','base'])
 return failure==='badjson'?'oops':JSON.stringify({type:'complete',status:failure==='skipped'?'review_skipped':'review_completed',outcome:'completed',findings:failure==='finding'?1:0,reviewedFiles:failure==='missing'?[]:['a']})
 }
 switch(args[0]){
 case 'rev-parse':return args[1]==='--show-prefix'?'':args[1]==='HEAD'?'sha':fetches===3&&failure==='moved'?'new':'tip'
 case 'branch':return 'feature/test'
 case 'remote':return 'https://github.com/example/test.git'
 case 'status':return failure==='dirty'?' M a':''
 case 'fetch':fetches++;return ''
 case 'ls-remote':return failure==='stale'?'old':'sha\trefs/heads/feature/test'
 case 'merge-base':return 'base'
 case 'diff':return args[1]==='--check'?'':'a\0'
 default:throw Error('unknown')
 }}
 const p=gate(['feature/test','title','body'],fake,(repo,data)=>{posted++;assert.equal(repo,'example/test');assert.equal(data.base,'development')})
 if(failure==='clean'){await p;assert.equal(reviewed,1);assert.equal(posted,1)}
 else {await assert.rejects(p);assert.equal(posted,0)}
}
console.log('PASS: policy, checks, 10 blocked scenarios and simulated success')
}
test()
