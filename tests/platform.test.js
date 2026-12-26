'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const Hub=require('../docs/core.js');
const read=file=>fs.readFileSync(path.join(__dirname,'../docs',file),'utf8');

function fixture() {
  const state=Hub.empty();
  state.day=1;
  state.custom.push({title:'<title>',scene:'',level:'',goal:'',items:Hub.types.map(type=>({
    type,title:type,script:type==='listening'?'_':'',context:'',ipa:'',meaning:'',note:'',
    prompts:['1','2'],models:['','']
  }))});
  Hub.validate(state);
  return [state,Hub.exercises(state.custom)];
}
test('starts empty and does not depend on a server',()=>{
  const state=Hub.validate(Hub.empty());
  assert.equal(state.day,0);
  assert.deepEqual(state.custom,[]);
  assert.deepEqual(state.attempts,[]);
  assert.deepEqual(state.drafts,{});
  assert.deepEqual(state.reviews,{});
  assert.match(read('index.html'),/lang="en-US"/);
  assert.doesNotMatch(read('app.js'),/fetch\(|XMLHttpRequest|WebSocket|https?:\/\//);
});
test('groups must be complete and repeated attempts retain their original whitespace',()=>{
  const [s,x]=fixture();
  assert.throws(()=>Hub.submit(s,x[1],['1',' '],true),/incomplete/);
  const answers=[' 1 ','2'];
  const a=Hub.submit(s,x[1],answers,false);
  const b=Hub.submit(s,x[1],answers,true);
  answers[0]='3';
  assert.notEqual(a.id,b.id);
  assert.equal(a.answers[0],' 1 ');
  assert.equal(Hub.exchange(s,x,[a.id,b.id]).rows.length,1);
  assert.deepEqual(Hub.validate(JSON.parse(JSON.stringify(s))),s);
});
test('feedback is atomic, scoped and cannot be replayed',()=>{
  const [s,x]=fixture();
  const a=Hub.submit(s,x[2],['1','2'],true);
  const b=Hub.submit(s,x[2],['3','4'],true);
  const file=Hub.exchange(s,x,[a.id,b.id]);
  for(const r of file.rows)r.comment='_';
  const bad=structuredClone(file);
  bad.rows[1].answers[1]='5';
  assert.throws(()=>Hub.importNotes(s,bad),/mismatch/);
  assert.equal(a.notes.length,0);
  b.status='saved';
  assert.throws(()=>Hub.importNotes(s,file),/mismatch/);
  b.status='pending';
  assert.equal(Hub.importNotes(s,file),2);
  assert.throws(()=>Hub.importNotes(s,file),/mismatch/);
  assert.equal(b.notes.length,1);
  assert.deepEqual(a.answers,['1','2']);
  Hub.validate(s);
});
test('review schedule and invalid imports',()=>{
  const [s,x]=fixture();
  Hub.rate(s,x[0].id,2,100);
  assert.equal(s.reviews[x[0].id].due,600100);
  Hub.rate(s,x[0].id,3,100);
  assert.equal(s.reviews[x[0].id].mark,'mastered');
  s.drafts.unknown=[];
  assert.throws(()=>Hub.validate(s));
});

// A minimal in-memory view adapter exercises rendering without browser storage.
function view() {
  const nodes={},events={},store=new Map();
  const node=k=>nodes[k]??={classList:{toggle(){},remove(){}},focus(){},innerHTML:''};
  const context=vm.createContext({
    document:{body:node('body'),documentElement:node('html'),getElementById:node,addEventListener:(k,f)=>events[k]=f},
    window:{scrollTo(){}},location:{pathname:'/'},structuredClone,crypto,
    localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}
  });
  const run=src=>vm.runInContext(src,context);
  for(const file of ['core.js','languages.js','app.js'])run(read(file));
  return {run,nodes,store,events,context};
}
test('all five locales render from an empty store and persist the selection',()=>{
  const {nodes,events,run,store}=view();
  assert.equal(nodes.html.lang,'en-US');
  assert.equal(store.size,0);
  assert.match(nodes.main.innerHTML,/Start your first lesson/);
  assert.ok(run('Object.values(labels).every(v=>v.length===5 && v.every(Boolean))'));
  for(const [,k] of read('app.js').matchAll(/\bt\('([A-Za-z]+)'\)/g))assert.ok(run('labels.'+k),k);
  for(const lang of ['zh-CN','ja-JP','es-ES','fr-FR','en-US']) {
    events.change({target:{id:'lang',value:lang}});
    assert.equal(nodes.html.lang,lang);
    assert.equal(store.get('english-practice-community:v1:/:lang'),lang);
    for(const route of ['courses','vocab','listening','speaking','reviews','inbox','archive','data','home']){
      run(`go('${route}')`);
      assert.doesNotMatch(nodes.main.innerHTML,/undefined|\[object Object\]/);
    }
  }
});
test('renders escaped content and exports instructional fields only',()=>{
  const {run,nodes,context}=view();
  const [s,x]=fixture();
  Hub.submit(s,x[2],['<script>','_'],true);
  s.custom[0].secret='private';
  context.fixtureState=s;
  run('state=fixtureState; go("lesson")');
  assert.match(nodes.main.innerHTML,/&lt;title&gt;/);
  assert.doesNotMatch(nodes.main.innerHTML,/<script>/);
  assert.doesNotMatch(run('JSON.stringify(pack(state.custom))'),/private|attempts|<script>/);
  for(const task of x)run(`go('task','${task.id}')`);
  run('go("reviews"); go("archive"); go("inbox"); go("home")');
});
test('cross-tab conflict leaves original in-memory state intact',()=>{
  const {run,store}=view();
  run('commit(s=>s.dark=true)');
  store.set('english-practice-community:v1:/','{}');
  assert.throws(()=>run('commit(s=>s.dark=false)'),/conflict/);
  assert.equal(run('state.dark'),true);
});
test('lesson editor, grouped task, draft, submission and feedback work together',()=>{
  const {run,nodes,context,events,store}=view();
  nodes.modal.close=()=>{};
  context.setTimeout=context.clearTimeout=()=>{};
  context.FormData=class {
    constructor(form){this.data=form.fields;}
    get(k){return this.data[k]??null;}
    getAll(k){return this.data[k]??[];}
    [Symbol.iterator](){return Object.entries(this.data)[Symbol.iterator]();}
  };
  const submit=(mode,fields,id='')=>events.submit({
    preventDefault(){},target:{id:mode==='answers'?mode:'editor',dataset:{mode,id},fields},submitter:{name:'pending'}
  });
  submit('create',{title:'_'});
  submit('add',{day:'1',type:'listening',script:'_',title:'_',prompt:['1','2'],model:['','']});
  run('go("task",tasks[0].id)');
  assert.doesNotMatch(nodes.main.innerHTML,/Model answer/);
  nodes.answers={fields:{answer:['1','2']}};
  events.input({target:{dataset:{},name:'answer'}});
  assert.equal(run('Object.keys(state.drafts).length'),1);
  submit('answers',nodes.answers.fields);
  assert.match(nodes.main.innerHTML,/Model answer/);
  assert.equal(run('Object.keys(state.drafts).length'),0);
  submit('feedback',{comment:'_',reason:'',natural:'',correction:'',tag:''},run('state.attempts[0].id'));
  const saved=Hub.validate(JSON.parse(store.get('english-practice-community:v1:/')));
  assert.equal(saved.attempts[0].status,'reviewed');
  assert.equal(saved.attempts[0].notes.length,1);
  assert.deepEqual(saved.attempts[0].answers,['1','2']);
});

test('progress counts exercises once and never marks a lesson complete',()=>{
  const {run,nodes,context}=view();
  const [s,x]=fixture();
  Hub.submit(s,x[1],['A','B'],true);
  Hub.submit(s,x[1],['C','D'],false);
  context.snapshot=s;
  run('state=snapshot;go("lesson")');
  assert.equal(run('answered(1).count'),1);
  assert.equal(run('answered(1).total'),x.length);
  assert.match(nodes.main.innerHTML,/aria-valuenow="1"/);
  assert.equal(run('state.completed.length'),0);
  assert.equal(run('progressBar(0)'),'');
});
test('cards escape lesson content on both faces and keep ratings hidden until flipped',()=>{
  const {run,nodes,context}=view();
  const [s]=fixture();
  const word=s.custom[0].items.find(x=>x.type==='vocab');
  word.title='<front>'; word.meaning='<back>';
  context.snapshot=s;
  run('state=snapshot;go("reviews")');
  const html=nodes.results.innerHTML;
  assert.match(html,/&lt;front&gt;/);
  assert.match(html,/&lt;back&gt;/);
  assert.match(html,/id="solution" aria-hidden="true"/);
  assert.match(html,/id="rating" hidden/);
  assert.doesNotMatch(html,/data-act="previous"|<front>|<back>/);
});
test('motion is local and switching themes keeps the current form intact',()=>{
  const {run,store,nodes}=view();
  nodes.main.innerHTML='in progress';
  run('dispatch("theme",null,{});dispatch("ambient")');
  assert.equal(nodes.main.innerHTML,'in progress');
  assert.equal(run('state.dark && paused'),true);
  assert.equal(store.get('english-practice-community:v1:/:pause'),'yes');
  assert.equal(run('"paused" in state'),false);
  run('dispatch("ambient")');
  assert.equal(run('paused'),false);
});

test('withdrawal protects drafts and preserves prior answers across restoration',()=>{
  const [s,tasks]=fixture(), x=tasks[0];
  const a=Hub.submit(s,x,[' first ','second'],true);
  const batch=Hub.exchange(s,tasks,[a.id]);
  s.drafts[x.id]=['existing',''];
  assert.throws(()=>Hub.move(s,a.id,'edit'),/existingDraft/);
  assert.equal(a.status,'pending');
  delete s.drafts[x.id];
  Hub.move(s,a.id,'edit');
  s.drafts[x.id][0]='changed';
  assert.equal(a.answers[0],' first ');
  assert.equal(a.status,'removed');
  assert.throws(()=>Hub.importNotes(s,batch),/mismatch/);
  Hub.move(s,a.id,'recover');
  Hub.move(s,a.id,'remove');
  assert.equal(Hub.validate(JSON.parse(JSON.stringify(s))).attempts[0].status,'removed');
});
test('general and linked notes never inflate progress or enter lesson packs',()=>{
  const [s,x]=fixture();
  delete s.knowledge;
  Hub.validate(s);
  s.knowledge.push({type:'grammar',title:'<tag>',note:'private note',days:[1],links:[x[0].id,x[1].id]});
  const {run,nodes}=view();
  run('state='+JSON.stringify(s)+';go("knowledge")');
  assert.match(nodes.results.innerHTML,/&lt;tag&gt;/);
  assert.equal(run('answered(1).total'),x.length);
  assert.doesNotMatch(run('JSON.stringify(pack(state.custom))'),/private note/);
  s.knowledge[0].links.push('unknown');
  assert.throws(()=>Hub.validate(s));
});

test('word practice advances on both save paths and restores a withdrawn draft',()=>{
  const [s]=fixture();
  const word=s.custom[0].items[0];
  s.custom[0].items.push({...word,title:'second'},{...word,title:'third'});
  const {run,events,context,nodes}=view();
  context.setTimeout=context.clearTimeout=()=>{};
  context.FormData=class{getAll(){return ['example','answer'];}};
  run('state='+JSON.stringify(s)+';go("task","d1-t1")');
  const submit=name=>events.submit({preventDefault(){},target:{id:'answers'},submitter:{name}});
  submit('saveOnly');
  assert.equal(run('current'),'d1-t7');
  submit('pending');
  assert.equal(run('current'),'d1-t8');
  run('dispatch("edit",state.attempts[1].id)');
  assert.equal(run('current'),'d1-t7');
  assert.match(nodes.main.innerHTML,/>example<\/textarea>/);
  run('go("activities")');
  assert.match(nodes.results.innerHTML,/third/);
  run('go("mistakes")');
  assert.equal(run('state.attempts.length'),2);
});
test('error tags count once per answer and escape markup',()=>{
  const [s,x]=fixture();
  const a=Hub.submit(s,x[0],['a','b'],true);
  const file=Hub.exchange(s,x,[a.id]);
  Object.assign(file.rows[0],{comment:'ok',tag:'<usage>, <usage>'});
  Hub.importNotes(s,file);
  assert.throws(()=>Hub.move(s,a.id,'edit'));
  const {run,nodes}=view();
  run('state='+JSON.stringify(s)+';go("mistakes")');
  assert.match(nodes.results.innerHTML,/&lt;usage&gt; · 1/);
});

test('vocabulary navigation follows the filtered lessons and lookup leaves the journal intact',()=>{
  const {run,context}=view();
  const [s]=fixture();
  s.custom.push(structuredClone(s.custom[0]));
  context.demo=s;
  run("state=demo;render()");
  const before=run("JSON.stringify(state)");
  const html=run("wordList(tasks.filter(x=>x.type==='vocab'))");
  assert.match(html,/data-act="jumpDay"/);
  assert.match(html,/id="words-2"/);
  assert.match(html,/data-act="lookup"/);
  assert.doesNotMatch(run("wordList(tasks.filter(x=>x.type==='vocab'&&x.day===2))"),/jumpDay/);
  assert.match(run("definition('vocab',[{},{}])"),/&lt;title&gt;/);
  assert.doesNotMatch(run("definition('<img>',[{},{}])"),/<img>/);
  assert.equal(before,run("JSON.stringify(state)"));
});
test('bundled dictionary scripts decode without network access',()=>{
  const window={};
  for(const name of ['glosses','sounds']){
    vm.runInNewContext(read(name+'.js'),{window});
    const raw=Buffer.from(window[name+'Data'],'base64');
    const entries=JSON.parse(require('node:zlib').gunzipSync(raw));
    assert.ok(Object.keys(entries).length>10000);
    if(name==='glosses')assert.ok(entries.achieve[0]);
    else assert.equal(entries.achieve[1],true);
  }
});
