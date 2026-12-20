import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import Hub from '../docs/core.js';
const root=new URL('../',import.meta.url);
execFileSync(process.execPath,['integration/build.mjs','--test'],{cwd:root});
const {default:app}=await import('../.test-build/server/index.mjs');

function createSite(){
  const db=new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('.test-build/drizzle/0000_journals.sql',root),'utf8'));
  const env={DB:{prepare(sql){
    const statement=db.prepare(sql);
    return {bind(...args){return {
      first:async()=>statement.get(...args),
      run:async()=>({meta:statement.run(...args)})
    };}};
  }}};
  function request(path,user='one',body,origin='https://site.test'){
    const headers={'content-type':'application/json','x-study-client':'1',origin};
    if(user)headers['oai-authenticated-user-id']=user;
    return app.fetch(new Request('https://site.test'+path,{
      method:!body?'GET':path==='/mcp'?'POST':'PUT',headers,body:JSON.stringify(body)
    }),env);
  }
  async function rpc(method,params,user){
    return (await request('/mcp',user,{jsonrpc:'2.0',id:1,method,params})).json();
  }
  async function call(name,args={},user='one'){
    const result=(await rpc('tools/call',{name,arguments:args},user)).result;
    if(result.isError)throw Error(result.content[0].text);
    return JSON.parse(result.content[0].text);
  }
  const get=async user=>(await request('/api/journal',user)).json();
  const put=async doc=>request('/api/journal',doc.owner,doc);
  return {request,rpc,call,get,put};
}
const item={type:'listening',title:'_',script:'_',prompts:['1','2']};
const setup={revision:0,lesson:{title:'_',items:[item]}};
test('discovery and metadata work without disclosing a journal',async()=>{
  const {rpc,request}=createSite();
  const discover=await rpc('server/discover',{},'');
  assert.ok(discover.result.supportedVersions.includes('2026-07-28'));
  assert.equal((await rpc('tools/list',{},'')).result.tools.length,6);
  assert.equal((await rpc('tools/call',{name:'study_overview'},'')).error.code,-32001);
  assert.equal((await request('/api/journal','')).status,401);
  assert.equal((await request('/api/journal','one',{},'https://other.test')).status,403);
});
test('identity and revision checks protect both transports',async()=>{
  const {request,get,put,call}=createSite();
  const before=await get();
  await call('add_lesson',setup);
  assert.equal((await get('two')).state.custom.length,0);
  assert.equal((await request('/api/journal','two',before)).status,403);
  assert.equal((await put(before)).status,409);
  await assert.rejects(call('add_lesson',setup),/changed/);
  await assert.rejects(call('study_overview',{owner:'two'}));
  await assert.rejects(call('read_lesson',{day:1},'two'));
  const current=await get();
  assert.equal((await put(current)).status,200);
  assert.equal((await put(current)).status,409);
});
test('teacher adds material and sees only explicitly queued answers',async()=>{
  const {call,get,put}=createSite();
  await call('add_lesson',setup);
  await call('add_exercises',{revision:1,day:1,items:[{type:'speaking',title:'_',prompts:['1','2']}]});
  const doc=await get(),s=doc.state,x=Hub.exercises(s.custom)[0];
  s.profile={level:'_',language:'_',goal:'_',guide:'_'};
  Hub.submit(s,x,['SAVED_ONLY','_'],false);
  const a=Hub.submit(s,x,[' A ','B'],true);
  s.drafts[x.id]=['PRIVATE_DRAFT',''];
  assert.equal((await put(doc)).status,200);
  const overview=await call('study_overview');
  const lesson=await call('read_lesson',{day:1});
  const batch=await call('pending_answers',{day:1});
  assert.equal(lesson.lesson.items.length,2);
  assert.equal(overview.profile.guide,'_');
  assert.equal(overview.pendingCount,1);
  assert.doesNotMatch(JSON.stringify({overview,lesson,batch}),/SAVED_ONLY|PRIVATE_DRAFT/);
  assert.deepEqual(batch.rows[0].answers,[' A ','B']);
  const feedback={revision:batch.revision,rows:[{id:a.id,task:a.task,comment:'_',tag:'_'}]};
  await assert.rejects(call('save_feedback',feedback,'two'));
  assert.equal((await call('save_feedback',feedback)).reviewed,1);
  await assert.rejects(call('save_feedback',feedback));
  const updated=(await get()).state;
  assert.equal(updated.attempts[0].status,'saved');
  assert.deepEqual(updated.attempts[1].answers,a.answers);
  assert.equal(updated.attempts[1].notes.length,1);
  assert.equal((await call('pending_answers')).total,0);
});
test('withdrawals and invalid rows reject an entire batch',async()=>{
  const {call,get,put}=createSite();
  await call('add_lesson',setup);
  const doc=await get(),x=Hub.exercises(doc.state.custom)[0];
  const rows=[0,1].map(()=>{
    const a=Hub.submit(doc.state,x,['1','2'],true);
    return {id:a.id,task:a.task,comment:'_'};
  });
  await put(doc);
  const batch=await call('pending_answers',{limit:1,offset:1});
  assert.equal(batch.rows[0].id,rows[1].id);
  const changed=await get();
  changed.state.attempts[1].status='saved';
  await put(changed);
  await assert.rejects(call('save_feedback',{revision:batch.revision,rows}));
  await assert.rejects(call('save_feedback',{revision:batch.revision+1,rows}));
  assert.equal((await get()).state.attempts[0].notes.length,0);
});
test('integrated client saves, reloads teacher changes, and stops on a conflict',async()=>{
  const {request,call,get}=createSite();
  const elements={},handlers={},memory=new Map();
  const node=k=>elements[k]??={parentElement:{},classList:{toggle(){},remove(){}},innerHTML:'',focus(){}};
  const ctx=vm.createContext({
    document:{getElementById:node,documentElement:node('html'),body:node('body'),addEventListener(){}},
    location:{pathname:'/'},crypto,structuredClone,window:{addEventListener:(k,f)=>handlers[k]=f,scrollTo(){}},
    localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v)},
    setTimeout:fn=>{handlers.timer=fn;return 1;},clearTimeout(){},
    fetch:(path,init)=>request(path,'one',init?.body?JSON.parse(init.body):undefined)
  });
  const run=s=>vm.runInContext(s,ctx);
  assert.match(await (await request('/')).text(),/syncStatus/);
  for(const f of ['core.js','languages.js','app.js']){
    const source=await (await request('/'+f)).text();
    await run(source);
  }
  assert.equal(run('state.day'),0);
  await call('add_lesson',setup);
  await handlers.focus();
  assert.equal(run('state.day'),1);
  run('commit(s=>s.dark=true)');
  await handlers.timer();
  assert.equal((await get()).state.dark,true);
  assert.equal(memory.size,0);
  await call('add_lesson',{...setup,revision:2});
  run('commit(s=>s.dark=false)');
  await handlers.timer();
  assert.match(node('syncStatus').textContent,/not synced/);
  assert.equal((await get()).state.custom.length,2);
});
