'use strict';
const Hub = (() => {
  const statuses = ['saved','pending','reviewed','removed'];
  const topics=['vocab','grammar','expressions','pronunciation','usage','notes'];
  const marks = ['new','learning','again','mastered'];
  const fields = ['comment','correction','natural','reason','tag'];
  const check = (ok, message = 'invalid') => { if (!ok) throw new Error(message); };
  const string = v => typeof v === 'string' && v.trim().length > 0;
  const timestamp = v => Number.isSafeInteger(v) && v > 0 && v < 8640000000000000;
  const validId = v => typeof v === 'string' && /^a-[0-9a-f-]{12,60}$/.test(v);

  const types = ['vocab','listening','speaking','grammar','practice','extra'];
  function exercises(list) {
    check(Array.isArray(list) && list.length <= 9999,'invalid');
    const result = [];
    list.forEach((c,i)=>{
      check(c && string(c.title) && typeof c.scene==='string' && typeof c.level==='string' &&
        typeof c.goal==='string' && Array.isArray(c.items), 'invalid');
      c.items.forEach((x,j)=>{
        check(types.includes(x.type) && string(x.title) && ['script','context','note','ipa','meaning'].every(k=>typeof x[k]==='string'));
        check(Array.isArray(x.prompts) && x.prompts.length && x.prompts.every(string) &&
          Array.isArray(x.models) && x.models.length===x.prompts.length && x.models.every(m=>typeof m==='string'),'invalid');
        if (x.type==='listening') check(string(x.script),'invalid');
        result.push({...x,id:'d'+(i+1)+'-t'+(j+1),day:i+1});
      });
    });
    return result;
  }
  function empty() {
    return {format:'practice-hub/v1',day:0,completed:[],knowledge:[],custom:[],attempts:[],reviews:{},drafts:{},dark:false};
  }
  function tuple(v,n) {
    return Array.isArray(v) && v.length===n && v.every(string);
  }
  function feedback(value) {
    check(value && fields.every(k=>typeof value[k]==='string') && string(value.comment), 'needComment');
    return Object.fromEntries(fields.map(k=>[k,value[k]]));
  }
  function validate(state) {
    check(state?.format==='practice-hub/v1' && Array.isArray(state.custom) && typeof state.dark==='boolean','invalid');
    const list = state.custom;
    const tasks = new Map(exercises(list).map(x=>[x.id,x]));
    const day = n=>Number.isInteger(n) && n>0 && n<=list.length;
    check((list.length ? day(state.day) : state.day===0) && Array.isArray(state.completed) && state.completed.every(day) && new Set(state.completed).size===state.completed.length);
    if (state.knowledge===undefined) state.knowledge=[];
    check(Array.isArray(state.knowledge));
    for(const k of state.knowledge){
      check(k && string(k.title) && string(k.note) && topics.includes(k.type));
      check(Array.isArray(k.days) && k.days.every(day) && new Set(k.days).size===k.days.length);
      check(Array.isArray(k.links) && k.links.every(id=>tasks.has(id)) && new Set(k.links).size===k.links.length);
    }
    const seen = new Set();
    check(Array.isArray(state.attempts));
    for (const a of state.attempts) {
      check(validId(a.id) && !seen.has(a.id) && timestamp(a.time) && tasks.has(a.task));
      seen.add(a.id);
      check(tuple(a.answers,tasks.get(a.task).prompts.length) && statuses.includes(a.status));
      check(Array.isArray(a.notes) && (a.status===statuses[2])===(a.notes.length>0));
      for (const f of a.notes) { feedback(f); check(timestamp(f.time)); }
    }
    for (const k of ['reviews','drafts']) check(state[k] && typeof state[k]==='object' && !Array.isArray(state[k]));
    for (const [id,r] of Object.entries(state.reviews)) {
      check(tasks.has(id) && marks.includes(r.mark) && timestamp(r.due) && Number.isInteger(r.stage) && r.stage>=0 && r.stage<=5);
    }
    for (const [id,d] of Object.entries(state.drafts)) {
      check(tasks.has(id) && Array.isArray(d) && d.length===tasks.get(id).prompts.length && d.every(v=>typeof v==='string'));
    }
    return state;
  }
  function submit(state,x,answers,pending) {
    check(tuple(answers,x.prompts.length),'incomplete');
    const a={id:'a-'+Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join(''),task:x.id,time:Date.now(),answers:[...answers],status:statuses[+!!pending],notes:[]};
    state.attempts.push(a);
    delete state.drafts[x.id];
    if (!state.reviews[x.id]) rate(state,x.id,1);
    return a;
  }
  function rate(state,id,choice,now=Date.now()) {
    check([1,2,3].includes(choice));
    const stage=choice===2 ? 0 : choice===3 ? 5 : Math.min(5,(state.reviews[id]?.stage||0)+1);
    const due=now+[10/1440,1,3,7,14,30][stage]*86400000;
    state.reviews[id]={stage,due,mark:marks[stage===5?3:choice]};
  }
  function exchange(state,tasks,ids) {
    const rows=state.attempts.filter(a=>a.status===statuses[1] && ids.includes(a.id)).map(a=>{
      const x=tasks.find(t=>t.id===a.task);
      return {id:a.id,task:x.id,day:x.day,type:x.type,title:x.title,material:x.script||x.context||'',
        prompts:x.prompts,answers:a.answers,comment:'',correction:'',natural:'',reason:'',tag:''};
    });
    check(rows.length,'empty');
    return {format:'practice-feedback/v1',rows};
  }
  // Validate the entire batch before touching any attempt.
  function importNotes(state,file) {
    check(file?.format==='practice-feedback/v1' && Array.isArray(file.rows) && file.rows.length,'invalid');
    const seen=new Set();
    const changes=file.rows.map(row=>{
      const a=state.attempts.find(item=>item.id===row.id);
      check(a && !seen.has(a.id) && a.status===statuses[1] && a.task===row.task &&
        JSON.stringify(a.answers)===JSON.stringify(row.answers),'mismatch');
      seen.add(a.id);
      return [a,feedback(row)];
    });
    for (const [a,note] of changes) {
      a.notes.push({...note,time:Date.now()});
      a.status=statuses[2];
    }
    return changes.length;
  }
  function move(state,id,action){
    const a=state.attempts.find(item=>item.id===id);
    const allowed={edit:['saved','pending'],remove:['saved'],recover:['removed'],queue:['saved']};
    check(a && Object.hasOwn(allowed,action) && allowed[action].includes(a.status),'mismatch');
    if(action==='edit'){
      const draft=state.drafts[a.task];
      check(!draft?.some(v=>v.trim())||JSON.stringify(draft)===JSON.stringify(a.answers),'existingDraft');
      state.drafts[a.task]=[...a.answers];
    }
    a.status=action==='recover'?'saved':action==='queue'?'pending':'removed';
    return a.task;
  }
  return {topics,move,types,statuses,marks,fields,exercises,empty,validate,feedback,submit,rate,exchange,importNotes};
})();
if (typeof module !== 'undefined') module.exports = Hub;
