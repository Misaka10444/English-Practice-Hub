'use strict';
const $ = id=>document.getElementById(id);
const main = $('main'), modal = $('modal');
const key = 'english-practice-community:v1:' + location.pathname.replace(/index\.html$/,'');
let state=Hub.empty(), lang='en-US', saved=null, blocked=false;
try {
  lang=localStorage.getItem(key+':lang') || lang;
  if (!Object.hasOwn(languages,lang)) lang='en-US';
  saved=localStorage.getItem(key);
  if (saved!==null) state=Hub.validate(JSON.parse(saved));
} catch { blocked=true; }
const t = k=>labels[k]?.[Object.keys(languages).indexOf(lang)] || k;
const h = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = ts=>new Date(ts).toLocaleString(lang,{dateStyle:'medium',timeStyle:'short'});
function dayKey(time) {
  const d=new Date(time);
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
let page='home', current='', tasks=[], filters={}, card=0, month=new Date(), toastTimer;
month.setDate(1);
// English Practice Hub interface artwork © 2026 Misaka10444. See LICENSE and NOTICE.
const paths={
  pauseFlow:'M8 5v14M16 5v14',playFlow:'M7 4l12 8-12 8z',
  check:'M4 12l5 5L20 6',alert:'M12 4v10m0 5v1',
  sun:'M12 7a5 5 0 1 0 .01 0M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1',
  home:'M3 4h7v7H3zM14 4h7v5h-7zM3 15h7v6H3zM14 13h7v8h-7z',
  courses:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  vocab:'M5 3h14v18H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M4 17h15M8 13l3-7 3 7M9 11h4',
  listening:'M3 15V11a9 9 0 0 1 18 0v4M3 13h4v8H5a2 2 0 0 1-2-2zM21 13h-4v8h2a2 2 0 0 0 2-2z',
  speaking:'M5 5h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V7a2 2 0 0 1 3-2M7 10h10M7 14h6',
  inbox:'M20 11v9H4V4h10M9 15l1-4 9-9 3 3-9 9z',
  archive:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v6l4 2',
  reviews:'M6 7h15v13H6zM3 16V4h14M10 13h7',
  data:'M4 4h16l2 9v7H2v-7zM2 13h6l2 3h4l2-3h6',
  theme:'M20 15a9 9 0 0 1-11-11A9 9 0 1 0 20 15Z',
  plus:'M5 12h14M12 5v14', arrow:'M4 12h16m-6-6 6 6-6 6',
  menu:'M3 5h18M3 12h18M3 19h18', close:'M6 6l12 12M6 18 18 6',
  left:'M15 6l-6 6 6 6',right:'M9 6l6 6-6 6',
  days:'M4 5h16v16H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4',
  due:'M12 2a10 10 0 1 0 .01 0M12 6v6l3 2',
  local:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  activities:'M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5',
  knowledge:'M12 6Q7 2 2 5v15q5-3 10 1 5-4 10-1V5q-5-3-10 1v15',
  mistakes:'M3 4h18v16H3zM7 9l6 6m0-6-6 6m9-6h2m-2 6h2',
  globe:'M12 2a10 10 0 1 0 .01 0M2 12h20M12 2q-9 10 0 20 9-10 0-20'
};
function icon(name) {
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]||paths.inbox}"/></svg>`;
}
const btn=(action,text,cls='',value='',symbol='')=>`<button type="button" class="${cls}" data-act="${action}" data-value="${h(value)}">${symbol?icon(symbol):''}${h(text)}</button>`;
const small=(action,name,label)=>`<button type="button" class="square" data-act="${action}" aria-label="${h(label)}" title="${h(label)}">${icon(name)}</button>`;
const options=(pairs,value)=>pairs.map(([k,v])=>`<option value="${h(k)}" ${String(value)===String(k)?'selected':''}>${h(v)}</option>`).join('');
const pairs=keys=>keys.map(k=>[k,t(k)]);
const dayName=d=>lang==='zh-CN'?`第 ${d} 课`:`${t('day')} ${d}`;
const dayOptions=()=>state.custom.map((c,i)=>[i+1,dayName(i+1)+' · '+c.title]);
const lesson=d=>state.custom[d-1];
const find=id=>tasks.find(x=>x.id===id);
const past=id=>state.attempts.filter(a=>a.task===id).reverse();
const mark=x=>state.reviews[x.id]?.mark||'new';
const due=x=>state.reviews[x.id]?.due<=Date.now();
const empty=()=>`<div class="empty">${icon('courses')}<h3>${t('empty')}</h3></div>`;
const tag=k=>`<span class="tag ${k}">${t(k)}</span>`;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const compact=window.matchMedia?.('(max-width: 920px)');
let paused=false, gesture=null;
try{paused=localStorage.getItem(key+':pause')==='yes';}catch{}
function applyMotion(){
  document.documentElement.classList.toggle('still',paused);
  const button=document.querySelector?.('[data-act="ambient"]');
  if(button){
    const label=t(paused?'resumeMotion':'pauseMotion');
    button.innerHTML=icon(paused?'playFlow':'pauseFlow');
    button.title=label;
    button.setAttribute('aria-label',label);
  }
}
function animateIn(el,offset=7){
  if(!el?.animate||paused||reducedMotion?.matches)return;
  el.getAnimations?.().filter(a=>a.id==='enter').forEach(a=>a.cancel());
  el.animate([{opacity:0,transform:`translateY(${offset}px)`},{opacity:1,transform:'translateY(0)'}],
    {id:'enter',duration:235,easing:'cubic-bezier(.2,.75,.22,1)'});
}
function setDrawer(open,restoreFocus=false){
  open=Boolean(open&&compact?.matches);
  document.body.classList.toggle('expanded',open);
  $('sidebar').inert=Boolean(compact?.matches&&!open);
  $('workspace').inert=open;
  const trigger=document.querySelector?.('[data-act="menu"]');
  trigger?.setAttribute('aria-expanded',String(open));
  trigger?.setAttribute('aria-controls','sidebar');
  if(open)$('sidebar').querySelector('.active')?.focus();
  else if(restoreFocus)trigger?.focus();
}
compact?.addEventListener?.('change',()=>setDrawer(false));

function answered(day){
  const ids=new Set(state.attempts.map(a=>a.task));
  const list=tasks.filter(x=>x.day===day);
  return {count:list.filter(x=>ids.has(x.id)).length,total:list.length};
}
function progressBar(day){
  const {count,total}=answered(day);
  if(!total)return '';
  return `<span class="coverage"><span>${t('attempted')}</span><b>${count} / ${total}</b></span>
    <span class="track" role="progressbar" aria-label="${t('attempted')}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${count}">
    <span style="width:${100*count/total}%"></span></span>`;
}

function reviewCard(x,index,total){
  const examples=[x.meaning,...x.models,x.note].filter(v=>v.trim());
  const recent=past(x.id)[0];
  const back=examples.length?examples:recent?.answers||[];
  const title=examples.length?t('model'):t('answer');
  const prompt=x.type==='vocab'?x.ipa:x.prompts.join('\n');
  return `<section class="card" aria-label="${t('reviews')}">
    <div class="row">${tag(mark(x))}<small aria-live="polite">${dayName(x.day)} · ${index+1} / ${total}</small>
    <div class="pager">${total>1?small('previous','left',t('previous'))+small('next','right',t('next')):''}</div></div>
    <button class="flip" type="button" data-act="flip" aria-expanded="false" aria-controls="solution">
      <span class="sheet">
        <span class="face front"><small>${t(x.type)}</small><strong>${h(x.title)}</strong>
          <span>${h(prompt)}</span><b>${t('flip')}</b></span>
        <span class="face reverse" id="solution" aria-hidden="true"><small>${title}</small>
          ${back.map(v=>`<span>${h(v)}</span>`).join('')}<b>${t('showFront')}</b></span>
      </span>
    </button>
    <div id="rating" hidden>${rateBar(x)}</div>
    ${btn('task',t('practice'),'link',x.id,'arrow')}</section>`;
}
function flip(button){
  const open=button.getAttribute('aria-expanded')!=='true';
  button.setAttribute('aria-expanded',String(open));
  button.querySelector('.front').setAttribute('aria-hidden',String(open));
  $('solution').setAttribute('aria-hidden',String(!open));
  $('rating').hidden=!open;
  if(open)animateIn($('rating'),4);
}
function changeCard(delta,focus=true){
  const count=deck().length;
  if(count<2)return;
  card=(card+delta+count)%count;
  results();
  const next=document.querySelector('.flip');
  if(focus)next?.focus({preventScroll:true});
  animateIn(next,4);
}
document.addEventListener('keydown',e=>{
  if(modal.open||e.defaultPrevented)return;
  if(document.body.classList.contains('expanded')){
    if(e.key==='Escape')setDrawer(false,true);
    return;
  }
  if(page!=='reviews'||e.ctrlKey||e.altKey||e.metaKey||!e.target.closest('.card'))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();
    changeCard(e.key==='ArrowRight'?1:-1);
  }
});
document.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.pointerType!=='touch')return;
  const target=e.target.closest('.flip');
  if(!target)return;
  gesture={id:e.pointerId,x:e.clientX,y:e.clientY,target};
});
document.addEventListener('pointercancel',()=>{gesture=null;});
document.addEventListener('pointerup',e=>{
  if(!gesture||gesture.id!==e.pointerId)return;
  const {target,x,y}=gesture;
  gesture=null;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(!target.isConnected||Math.abs(dx)<54||Math.abs(dx)<1.6*Math.abs(dy)||deck().length<2)return;
  // Ignore the synthetic click after a horizontal swipe. Vertical motion stays native.
  target.addEventListener('click',ev=>ev.stopPropagation(),{once:true});
  changeCard(dx<0?1:-1,false);
});
function notify(message,issue=false) {
  if (modal.open) {
    $('editorError').textContent=message;
    return;
  }
  const toast=$('toast');
  toast.classList.toggle('issue',issue);
  toast.innerHTML=icon(issue?'alert':'check')+'<span>'+h(message)+'</span>';
  toast.getAnimations?.().forEach(a=>a.cancel());
  if(!paused&&!reducedMotion?.matches&&toast.animate){
    toast.animate([{opacity:0,translate:'0 7px'},{opacity:1,translate:'0 0',offset:.07},
      {opacity:1,translate:'0 0',offset:.93},{opacity:0,translate:'0 3px'}],{duration:3400,fill:'forwards'});
  }
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('toast').textContent='',3400);
}
function error(e) {
  notify(t(Object.hasOwn(labels,e.message)?e.message:'invalid'),true);
}
function commit(change) {
  if (blocked) throw Error('storage');
  const next=structuredClone(state);
  change(next);
  Hub.validate(next);
  const raw=JSON.stringify(next);
  try {
    if (localStorage.getItem(key)!==saved) throw Error('conflict');
    localStorage.setItem(key,raw);
  } catch(e) { throw Error(e.message==='conflict'?'conflict':'storage'); }
  saved=raw;
  state=next;
}
function go(to,id='') {
  window.speechSynthesis?.cancel();
  setDrawer(false);
  page=to; current=id; filters={}; card=0;
  render();
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  animateIn(main);
}
function render() {
  tasks=Hub.exercises(state.custom);
  document.documentElement.lang=lang;
  document.documentElement.classList.toggle('dark',state.dark);
  const route=page==='lesson'||page==='task'?'courses':page;
  const module=page==='task'?find(current)?.type:route;
  document.documentElement.setAttribute?.('data-module',module);
  const nav=k=>btn('go',t(k),route===k?'active':'',k,k);
  $('sidebar').innerHTML=`<div class="brand"><img src="book.svg" width="40" alt=""><span>English<br>Practice Hub</span>${small('dismiss','close',t('close'))}</div>
    <nav>${nav('home')}<b>${t('learn')}</b>${['courses','activities','knowledge','vocab','listening','speaking','grammar'].map(nav).join('')}
    <b>${t('track')}</b>${['reviews','mistakes','inbox','archive'].map(nav).join('')}</nav>
    <div class="bottom">${nav('data')}<small>${icon('local')}${t('local')}</small></div>`;
  $('toolbar').innerHTML=`${small('menu','menu',t('menu'))}<strong>${t(route)}</strong>
    <label class="locale">${icon('globe')}<select aria-label="${t('language')}" id="lang">${options(Object.entries(languages),lang)}</select></label>
    ${small('theme',state.dark?'sun':'theme',t('theme'))}`;
  $('sidebar').querySelector?.('.active')?.setAttribute('aria-current','page');
  setDrawer(false);
  if (blocked) {main.innerHTML=`<p role="alert">${t('storage')}</p>`;return;}
  if(page==='home') home();
  else if(page==='lesson') lessonView();
  else if(page==='task') taskView();
  else if(page==='data') dataView();
  else browse();
  applyMotion();
}
function totals() {
  return {days:new Set(state.attempts.map(a=>dayKey(a.time))).size,attempts:state.attempts.length,
    words:tasks.filter(x=>x.type==='vocab').length,due:tasks.filter(due).length};
}
function home() {
  const c=lesson(state.day);
  const order=dayOptions().reverse().sort(([a],[b])=>Number(b===state.day)-Number(a===state.day));
  main.innerHTML=`<section class="hero">
    ${small('ambient','pauseFlow',t('pauseMotion'))}
    <div><div class="eyebrow">${c?dayName(state.day)+' · '+t('resume'):t('welcome')}</div>
    <h1>${c?h(c.title):t('start')}</h1><p>${c?h(c.goal||c.scene):t('intro')}</p>
    ${c?btn('lesson',t('open'),'primary',state.day,'arrow'):btn('create',t('create'),'primary','','plus')}</div>
    <img src="library.svg" alt=""></section>
    ${c&&c.items.length?`<div class="home-progress">${progressBar(state.day)}</div>`:''}
    <div class="metrics">${Object.entries(totals()).map(([k,n],i)=>`<button data-act="go" data-value="${['archive','archive','vocab','reviews'][i]}">
    <i>${icon(['days','inbox','vocab','due'][i])}</i><span><strong>${n}</strong>${t(k)}</span></button>`).join('')}</div>
    <div class="grid"><section class="panel"><div class="row"><h2>${t('recent')}</h2>${btn('go',t('see'),'link','courses','arrow')}</div>
    ${c?order.slice(0,4).map(([d])=>lessonRow(d)).join(''):`<div class="empty">${icon('courses')}<h3>${t('noLessons')}</h3>
    <p>${t('emptyHelp')}</p>${btn('importPack',t('importPack'),'link')}</div>`}</section>
    <section class="panel" id="calendar"></section></div>`;
  calendar();
}
function calendar() {
  const dates=new Set(state.attempts.map(a=>dayKey(a.time)));
  const d=new Date(month), today=dayKey(Date.now());
  let cells='';
  for(let i=0;i<7;i++) cells+=`<b>${new Date(2024,0,i+1).toLocaleDateString(lang,{weekday:'narrow'})}</b>`;
  cells+='<span></span>'.repeat((d.getDay()+6)%7);
  while (d.getMonth()===month.getMonth()) {
    const k=dayKey(d);
    cells+=`<span class="${dates.has(k)?'studied ':''}${today===k?'today':''}">${d.getDate()}</span>`;
    d.setDate(d.getDate()+1);
  }
  $('calendar').innerHTML=`<h2>${t('activity')}</h2><div class="row">${small('prev','left','‹')}
    ${month.toLocaleDateString(lang,{year:'numeric',month:'long'})}${small('nextMonth','right','›')}</div><div class="dates">${cells}</div>`;
}
function lessonRow(d) {
  const c=lesson(d), {count}=answered(d);
  return `<button class="line" data-act="lesson" data-value="${d}"><span class="number">${String(d).padStart(2,'0')}</span>
    <span class="grow"><strong>${h(c.title)}</strong><small>${h([c.level,c.scene].filter(Boolean).join(' · '))}</small></span>
    ${state.completed.includes(d)?tag('completed'):`<small>${count} / ${c.items.length}</small>`}${icon('right')}</button>`;
}
function taskRow(x) {
  return `<button class="line" data-kind="${x.type}" data-act="task" data-value="${x.id}"><i>${icon(x.type)}</i>
    <span class="grow"><strong>${h(x.title)}</strong><small>${dayName(x.day)} · ${t(x.type)} · ${t('attempts')} ${past(x.id).length}</small></span>
    ${tag(mark(x))}${icon('right')}</button>`;
}
function groups(list,draw){
  return (draw===reference?Hub.topics:Hub.types).map(type=>{
    const rows=list.filter(x=>x.type===type);
    return rows.length?`<section class="unit" data-kind="${type}"><h3>${icon(type)} ${t(type)} · ${rows.length}</h3>${rows.map(draw).join('')}</section>`:'';
  }).join('');
}
function noteDays(k){
  return [...new Set([...k.days,...k.links.map(id=>find(id).day)])];
}
function reference(k){
  const days=noteDays(k);
  return `<article class="reference"><small>${days.map(dayName).join(' · ')||t('general')}</small>
    <h3>${h(k.title)}</h3><p>${h(k.note)}</p>
    ${btn('editNote',t('editNote'),'link',state.knowledge.indexOf(k))}
    ${k.links.map(id=>btn('task',find(id).title,'link',id,'arrow')).join('')}</article>`;
}
// These optional static dictionaries are shared by all word cards in this tab.
let dictionary;
async function loadWordData(name) {
  const prop=name+'Data';
  if(!window[prop])await new Promise((resolve,reject)=>{
    const el=document.createElement('script');
    el.src=name+'.js';
    el.onload=resolve;
    el.onerror=reject;
    document.head.append(el);
  });
  const bytes=Uint8Array.from(atob(window[prop]),c=>c.charCodeAt(0));
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const data=await new Response(stream).json();
  delete window[prop];
  return data;
}
function dictionaries(){
  if(!dictionary)dictionary=Promise.all(['glosses','sounds'].map(loadWordData)).catch(err=>{
    dictionary=null;
    throw err;
  });
  return dictionary;
}
const wordKey=s=>s.trim().toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
function definition(term,[glosses,sounds]){
  const k=wordKey(term);
  const [meaning,legacy]=Object.hasOwn(glosses,k)?glosses[k]:[];
  const [ipa,us,variants]=Object.hasOwn(sounds,k)?sounds[k]:[];
  const pronunciation=ipa||legacy&&'/'+legacy.split(/[;,]/)[0]+'/';
  const local=tasks.filter(x=>x.type==='vocab'&&wordKey(x.title)===k);
  return `<h3 lang="en">${h(term)}</h3>
    ${pronunciation?`<p lang="en">${h(pronunciation)} <small>${ipa?(us?'Wiktionary · US':'Wiktionary'):'ECDICT'}</small></p>`:''}
    ${variants?`<small>${t('variants')}</small>`:''}
    ${meaning?`<p><small>ECDICT · ${t('chinese')}</small></p><p lang="zh-CN">${h(meaning)}</p>`:`<p>${t('noEntry')}</p>`}
    ${local.map(x=>`<section class="reference"><b>${dayName(x.day)} · ${h(state.custom[x.day-1].title)}</b>
    <p>${h(x.meaning)}</p>${x.models.filter(Boolean).map(m=>`<p>${h(m)}</p>`).join('')}</section>`).join('')}
    <a href="dictionary.txt" target="_blank" rel="noopener">${t('dataCredit')}</a>`;
}
function lookup(id){
  const word=id?find(id)?.title:'';
  modal.innerHTML=`<div class="row"><h2 id="modal-title">${t('dictionary')}</h2>${small('cancel','close',t('close'))}</div>
    <form id="lookup" class="lookup"><input id="queryWord" aria-label="${t('queryWord')}" placeholder="${t('queryWord')}" maxlength="250" required value="${h(word)}">
    <button class="primary">${t('lookUp')}</button></form>
    <div id="editorError" role="alert"></div><div id="definitions" aria-live="polite"></div>`;
  modal.showModal();animateIn(modal);
  if(word)searchDictionary();
  else $('queryWord').focus();
}
async function searchDictionary(){
  const term=$('queryWord').value.trim(),result=$('definitions');
  if(!term)return;
  result.textContent=t('lookingUp');
  try{
    const data=await dictionaries();
    if(result.isConnected&&$('queryWord')?.value.trim()===term)result.innerHTML=definition(term,data);
  }catch{result.textContent=t('dictError');}
}
function wordList(rows){
  const days=[...new Set(rows.map(x=>x.day))].sort((a,b)=>a-b);
  const jumps=days.length>1?`<div class="jump-days" role="group" aria-label="${t('jumpDay')}">${days.map(n=>btn('jumpDay',dayName(n),'',n)).join('')}</div>`:'';
  return jumps+state.custom.map((c,i)=>{
    const words=rows.filter(x=>x.day===i+1);
    if(!words.length)return '';
    return `<section class="unit word-unit" tabindex="-1" id="words-${i+1}"><h2>${dayName(i+1)} · ${h(c.title)} <small>${words.length}</small></h2>
      <div class="tiles">${words.map(x=>`<article class="reference"><div class="row"><h3>${h(x.title)}</h3>${tag(mark(x))}</div>
      <small>${h(x.ipa)}</small><p>${h(x.meaning)}</p>${x.models.filter(Boolean).map(ex=>`<p>${h(ex)}</p>`).join('')}
      <div class="actions">${btn('lookup',t('lookUp'),'link',x.id,'vocab')}${btn('task',t('practice'),'link',x.id,'arrow')}</div></article>`).join('')}</div></section>`;
  }).join('');
}
function wordRun(x){
  return x.type==='vocab'?tasks.filter(w=>w.day===x.day&&w.type==='vocab'):[];
}
function wordControls(x){
  const run=wordRun(x), i=run.findIndex(w=>w.id===x.id);
  if(i<0)return '';
  return `<div class="row run">${i?small('backWord','left',t('previous')):'<span></span>'}
    <strong>${t('vocab')} · ${i+1} / ${run.length}</strong>
    ${i+1<run.length?small('forwardWord','right',t('next')):'<span></span>'}</div>`;
}
function lessonView() {
  const c=lesson(state.day), done=state.completed.includes(state.day);
  const list=tasks.filter(x=>x.day===state.day);
  main.innerHTML=`${btn('go',t('courses'),'link','courses','left')}<div class="row"><h1>${h(c.title)}</h1>
    ${btn('finish',t(done?'reopen':'finish'))}</div><p>${h([dayName(state.day),c.level,c.scene,c.goal].filter(Boolean).join(' · '))}</p>
    <section class="panel"><div class="row"><h2>${t('tasks')} · ${list.length}</h2>${btn('add',t('add'),'primary','','plus')}</div>
    ${progressBar(state.day)}${groups(list,taskRow)||empty()}</section>
    ${linkedNotes(state.day)}
    <h2>${t('archive')}</h2>${historyCards(state.attempts.filter(a=>find(a.task).day===state.day).reverse())}`;
}
function linkedNotes(day){
  const list=state.knowledge.filter(k=>noteDays(k).includes(day));
  return list.length?`<details class="panel"><summary>${t('knowledge')} · ${list.length}</summary>${groups(list,reference)}</details>`:'';
}
function rateBar(x) {
  return `<div class="actions">${[2,1,3].map(i=>btn('rate',t(Hub.marks[i]),'',x.id+':'+i)).join('')}</div>`;
}
function models(x) {
  return `<div class="sample">${[x.meaning,...x.models,x.note].filter(Boolean).map(v=>`<p>${h(v)}</p>`).join('')||'—'}</div>`;
}
function taskView() {
  const x=find(current), previous=past(current), draft=state.drafts[current];
  const spoken=x.type==='speaking';
  const n=spoken?(x.prompts.findIndex((_,i)=>!draft?.[i]?.trim())+1||x.prompts.length):x.prompts.length;
  main.innerHTML=`${btn('lesson',dayName(x.day)+' · '+lesson(x.day).title,'link',x.day,'left')}
    <section class="panel task-panel"><div class="row">${tag(x.type)}${tag(mark(x))}</div>
    ${wordControls(x)}<h1>${h(x.title)}</h1><p>${h(x.ipa||x.context)}</p>
    ${x.script||x.type==='vocab'?`<div class="actions">${btn('play',t('play'),'','', 'listening')}${btn('stop',t('stop'))}
    <select id="speed" aria-label="${t('speed')}">${options([.65,.8,1,1.15].map(v=>[v,v+'×']),1)}</select></div><small>${t('speechInfo')}</small>`:''}
    ${x.script?`<details><summary>${t('script')}</summary><p>${h(x.script)}</p></details>`:''}
    <form id="answers">${x.prompts.map((p,i)=>`<label class="question" ${i>=n?'hidden':''}>${i+1}. ${h(x.type==='vocab'?t('sentence'):p)}
    <textarea name="answer" placeholder="${t('answer')}" rows="3">${h(draft?.[i])}</textarea></label>`).join('')}
    <small id="draft" role="status">${draft?t('draft'):''}</small>
    <div class="actions">${spoken&&n<x.prompts.length?btn('turn',t('nextTurn'),'primary'):''}
    <button name="saveOnly" ${n<x.prompts.length?'hidden':''}>${t(wordRun(x).at(-1)?.id!==x.id&&x.type==='vocab'?'wordNext':'only')}</button>
    <button class="primary" name="pending" ${n<x.prompts.length?'hidden':''}>${t('queue')}</button></div>
    <small>${t('queueInfo')}</small></form>
    ${previous.length?`<details><summary>${t('model')}</summary>${models(x)}${rateBar(x)}</details>`:''}</section>
    <h2>${t('archive')}</h2>${historyCards(previous)}`;
}
function historyCards(rows) {
  return rows.map(a=>{
    const x=find(a.task);
    return `${page==='inbox'&&filters.status==='saved'?`<label class="choice"><input type="checkbox" name="picked" value="${a.id}">${h(x.title)} · ${date(a.time)}</label>`:''}<details class="panel record"><summary>${tag(a.status)} ${h(x.title)} <small>${dayName(x.day)} · ${date(a.time)}</small></summary>
    ${x.script?`<details><summary>${t('script')}</summary><p>${h(x.script)}</p></details>`:''}
    ${a.answers.map((s,i)=>`<p><b>${i+1}. ${h(x.type==='vocab'?t('sentence'):x.prompts[i])}</b></p><blockquote>${h(s)}</blockquote>`).join('')}
    ${a.notes.map(f=>`<section class="sample"><small>${date(f.time)}</small>${Hub.fields.filter(k=>f[k]).map(k=>`<p><b>${t(k)}</b><br>${h(f[k])}</p>`).join('')}</section>`).join('')}
    <div class="actions">${a.status==='removed'?btn('recover',t('recover'),'',a.id):
      a.status==='pending'?btn('edit',t('returnEdit'),'',a.id):
      a.status==='saved'?btn('edit',t('revise'),'',a.id)+btn('queue',t('queue'),'',a.id)+btn('removeSaved',t('shelve'),'link',a.id):''}
    ${a.status==='removed'?'':btn('feedback',t('feedback'),'',a.id)}${btn('task',t('retry'),'link',a.task,'arrow')}</div></details>`;
  }).join('')||empty();
}

function browse() {
  const log=['inbox','archive'].includes(page), lessons=page==='courses', cards=page==='reviews';
  if(page==='inbox' && filters.status===undefined) filters.status='pending';
  const pick=(k,values)=>`<select data-filter="${k}" aria-label="${t(k)}">${options([['',t(k)+' · '+t('all')],...values],filters[k])}</select>`;
  const actions=page==='knowledge'?btn('newNote',t('newNote'),'primary','','plus'):page==='mistakes'?'':lessons?btn('create',t('create'),'primary','','plus'):page==='inbox'?
    (['removed','reviewed'].includes(filters.status)?'':filters.status==='saved'?btn('queuePicked',t('selectSaved'),'primary')+btn('queueSaved',t('bulk')):btn('exportQueue',t('exportQueue'),'primary'))+btn('importQueue',t('importQueue')):!log?
    btn('add',t('add'),'primary',page,'plus'):'';
  main.innerHTML=`<div class="row"><h1>${t(page)}</h1><div class="actions">${actions}</div></div>
  ${page==='inbox'?`<p>${t('queueInfo')}</p>`:''}
  <div class="filters"><input type="search" data-filter="q" placeholder="${t('search')}" aria-label="${t('search')}" value="${h(filters.q)}">
  ${lessons?'':pick('day',dayOptions())}${page==='knowledge'?pick('type',pairs(Hub.topics)):log||cards||page==='mistakes'||page==='activities'?pick('type',pairs(Hub.types)):''}
  ${log?pick('status',pairs(Hub.statuses))+['from','to'].map(k=>`<label>${t(k)} <input type="date" data-filter="${k}" value="${h(filters[k])}"></label>`).join(''):
    lessons||page==='knowledge'?'':pick('progress',pairs([...Hub.marks,'due']))}</div>
  <div id="results"></div>`;
  results();
}
function matches(values) {
  return values.join('\n').toLocaleLowerCase().includes((filters.q||'').trim().toLocaleLowerCase());
}
function inScope(x) {
  return (!filters.day||x.day===Number(filters.day)) && (!filters.type||filters.type===x.type) &&
    (!filters.progress||(filters.progress==='due'?due(x):mark(x)===filters.progress));
}
function searchText(x) {
  const c=lesson(x.day);
  return [x.title,x.context,x.meaning,x.note,x.script,...x.prompts,...x.models,x.ipa,c.title,c.scene,c.level];
}
function logs() {
  return state.attempts.filter(a=>{
    const x=find(a.task), day=dayKey(a.time);
    return inScope(x) && (!filters.status||filters.status===a.status) &&
      (!filters.from||day>=filters.from) && (!filters.to||day<=filters.to) &&
      matches([...searchText(x),...a.answers,...a.notes.flatMap(f=>Hub.fields.map(k=>f[k]))]);
  }).reverse();
}
function deck() {
  return tasks.filter(x=>inScope(x)&&matches(searchText(x))&&(x.type==='vocab'||past(x.id).length))
    .sort((a,b)=>(state.reviews[a.id]?.due||0)-(state.reviews[b.id]?.due||0));
}
function results() {
  let html='';
  if(page==='activities'){
    const rows=tasks.filter(x=>inScope(x)&&matches(searchText(x)));
    $('results').innerHTML=state.custom.map((c,i)=>{
      const list=rows.filter(x=>x.day===i+1);
      return list.length?`<section class="panel">${btn('lesson',dayName(i+1)+' · '+c.title,'link',i+1,'arrow')}${groups(list,taskRow)}</section>`:'';
    }).join('')||empty();return;
  } else if(page==='knowledge'){
    const notes=state.knowledge.filter(k=>(!filters.day||noteDays(k).includes(+filters.day))&&
      (!filters.type||k.type===filters.type)&&matches([k.title,k.note,...k.links.map(id=>find(id).title)]));
    const words=tasks.filter(x=>x.type==='vocab'&&inScope(x)&&matches(searchText(x)));
    $('results').innerHTML=(groups(notes,reference)+wordList(words))||empty();return;
  } else if(page==='vocab'){
    $('results').innerHTML=btn('lookup',t('dictionary'),'','','vocab')+(wordList(tasks.filter(x=>x.type==='vocab'&&inScope(x)&&matches(searchText(x))))||empty());return;
  } else if(page==='mistakes'){
    const counts=new Map();
    for(const a of state.attempts){
      const x=find(a.task);
      if(!inScope(x))continue;
      const tags=new Set(a.notes.flatMap(f=>f.tag.split(/[,，、;；\n]/).map(v=>v.trim()).filter(Boolean)));
      for(const name of tags){
        if(!matches([name,...searchText(x)]))continue;
        if(!counts.has(name))counts.set(name,{n:0,rows:[]});
        const group=counts.get(name);
        group.n++;group.rows.push(a);
      }
    }
    $('results').innerHTML=[...counts].sort((a,b)=>b[1].n-a[1].n).map(([name,g])=>
      `<details class="panel"><summary>${h(name)} · ${g.n}</summary>${historyCards(g.rows.reverse())}</details>`).join('')||empty();return;
  } else if(page==='courses') {
    html=state.custom.map((c,i)=>matches([c.title,c.scene,c.goal,c.level])?lessonRow(i+1):'').join('');
  } else if(['archive','inbox'].includes(page)) {
    $('results').innerHTML=historyCards(logs());return;
  } else if(page==='reviews') {
    const list=deck();
    card=card%list.length||0;
    const x=list[card];
    if(x)html=reviewCard(x,card,list.length);
  } else {
    html=tasks.filter(x=>x.type===page&&inScope(x)&&matches(searchText(x))).map(taskRow).join('');
  }
  $('results').innerHTML=`<div class="panel">${html||empty()}</div>`;
}
function dataView() {
  main.innerHTML=`<h1>${t('data')}</h1>`+[
    ['backup','privacy','restore'],['pack','packHelp','importPack'],['stats','statsHelp']
  ].map(([a,b,c])=>`<section class="panel"><h2>${t(a)}</h2><p>${t(b)}</p>
  <div class="actions">${btn(a,t(a),'primary')}${c?btn(c,t(c)):''}</div></section>`).join('');
}
const input=(k,required=false,multi=false,name=k)=>`<label>${t(k)}${required?' *':''}
  ${multi?`<textarea rows="3" name="${name}" ${required?'required':''}></textarea>`:`<input name="${name}" ${required?'required':''}>`}</label>`;
function show(action,content,id='') {
  modal.innerHTML=`<form id="editor" data-mode="${action}" data-id="${id}">
    <div class="row"><h2 id="modal-title">${t(action)}</h2>${small('cancel','close',t('close'))}</div>
    ${content}<p role="alert" id="editorError"></p><footer class="actions">${btn('cancel',t('cancel'))}<button class="primary">${t('save')}</button></footer></form>`;
  modal.showModal();animateIn(modal);
}
function part(type,removable) {
  return `<fieldset>${input(type==='speaking'?'turn':'prompt',true,true,'prompt')}${input('model',false,true)}
    ${removable?btn('remove',t('remove'),'link'):''}</fieldset>`;
}
function fields() {
  const type=$('kind').value;
  const grouped=['listening','speaking'].includes(type);
  $('fields').innerHTML=type==='vocab'?input('word',true,false,'title')+input('ipa')+input('meaning',true)+input('example',false,true,'model'):
    input('title',true)+(type==='listening'?input('script',true,true):input('context',false,true))+
    `<div id="parts">${part(type,false)}</div>`+(grouped?btn('more',t(type==='speaking'?'nextTurn':'more'),'link','','plus'):'')+input('note',false,true);
}
function edit(action,value) {
  if(action==='create'||(action==='add'&&!state.day)) {
    show('create',input('title',true)+input('scene')+input('level')+input('goal',false,true));
  } else if(action==='add') {
    show('add',`<label>${t('courses')}<select name="day">${options(dayOptions(),state.day)}</select></label>
      <label>${t('type')}<select id="kind" name="type">${options(pairs(Hub.types),value)}</select></label><div id="fields"></div>`);
    fields();
  } else {
    const a=state.attempts.find(a=>a.id===value);
    show(action,`<blockquote>${h(a.answers.join('\n'))}</blockquote>`+Hub.fields.map(k=>input(k,k==='comment',k!=='tag')).join(''),value);
  }
}
function saveEdit(form) {
  const data=new FormData(form), mode=form.dataset.mode;
  const get=k=>String(data.get(k)??'').trim();
  if(mode==='newNote'||mode==='editNote'){
    const entry={title:get('title'),note:get('note'),type:get('type'),days:data.getAll('days').map(Number),links:data.getAll('links')};
    commit(s=>{
      if(mode==='newNote')s.knowledge.push(entry);
      else s.knowledge[Number(form.dataset.id)]=entry;
    });
    modal.close();go('knowledge');return;
  }
  if (mode==='create') {
    commit(s=>{
      s.custom.push({title:get('title'),scene:get('scene'),level:get('level'),goal:get('goal'),items:[]});
      s.day=s.custom.length;
    });
  } else if(mode==='add') {
    const type=get('type'), day=Number(get('day'));
    const item={type,title:get('title'),script:get('script'),ipa:get('ipa'),meaning:get('meaning'),context:get('context'),note:get('note'),
      prompts:type==='vocab'?['Use this in a sentence.']:data.getAll('prompt').map(v=>v.trim()),models:data.getAll('model').map(v=>v.trim())};
    commit(s=>{
      s.day=day;
      s.custom[day-1].items.push(item);
      s.completed=s.completed.filter(d=>d!==day);
    });
  } else {
    const f=Hub.feedback(Object.fromEntries(data));
    commit(s=>{
      const a=s.attempts.find(a=>a.id===form.dataset.id);
      a.notes.push({...f,time:Date.now()}); a.status='reviewed';
    });
  }
  modal.close();
  if(mode!=='feedback') go('lesson'); else render();
  notify(t(mode==='feedback'?'reviewed':'ok'));
}
function download(name,obj) {
  const link=document.createElement('a'), plain=typeof obj==='string';
  const url=URL.createObjectURL(new Blob([plain?obj:JSON.stringify(obj,null,2)],{type:plain?'text/plain;charset=utf-8':'application/json'}));
  link.href=url;
  link.download='practice-'+name+'-'+dayKey(Date.now())+(plain?'.txt':'.json');
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
// Project only instructional fields when sharing a lesson pack.
function pack(list) {
  Hub.exercises(list);
  return list.map(({title,level,scene,goal,items})=>({title,level,scene,goal,
    items:items.map(({type,title,ipa,meaning,context,script,note,prompts,models})=>
      ({type,title,ipa,meaning,context,script,note,prompts,models}))}));
}
function loadFile(action) {
  const input=document.createElement('input');
  input.type='file';input.accept='.json,application/json';
  input.onchange=async()=>{
    try {
      const file=input.files[0]; if(!file)return;
      const data=JSON.parse(await file.text());
      let message=t('ok');
      if(action==='restore') {
        Hub.validate(data);
        if(!confirm(t('replace')))return;
        commit(s=>{for(const k of Object.keys(Hub.empty()))s[k]=data[k];});
      } else if(action==='importPack') {
        if(data.format!=='practice-lessons/v1'||!data.lessons?.length)throw Error('invalid');
        const lessons=pack(data.lessons);
        commit(s=>{s.day=s.custom.length+1;s.custom.push(...lessons);});
      } else {
        commit(s=>{message=t('reviewed')+' · '+Hub.importNotes(s,data);});
      }
      go(action==='importQueue'?'archive':'home');
      notify(message);
    } catch(e){error(e);}
  };
  input.click();
}
function play() {
  const x=find(current);
  if(!window.speechSynthesis)throw Error('noSpeech');
  speechSynthesis.cancel();
  const msg=new SpeechSynthesisUtterance(x.script||x.title);
  msg.lang='en-US';msg.rate=Number($('speed').value);
  msg.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))notify(t('noSpeech'));};
  speechSynthesis.speak(msg);
}
function dispatch(action,v,b) {
  switch(action) {
    case 'lookup':lookup(v);break;
    case 'jumpDay':{
      const target=$('words-'+v);
      if(!target)break;
      b.parentElement.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:paused||reducedMotion?.matches?'instant':'smooth'});
      break;
    }
    case 'menu':setDrawer(true);break;
    case 'dismiss':setDrawer(false,true);break;
    case 'ambient':
      paused=!paused;
      try{localStorage.setItem(key+':pause',paused?'yes':'no');}catch{}
      applyMotion();break;
    case 'go':
      go(v);
      if(v==='reviews' && b.closest('.metrics')){filters.progress='due';browse();}
      break;
    case 'theme':
      commit(s=>s.dark=!s.dark);
      document.documentElement.classList.toggle('dark',state.dark);
      b.innerHTML=icon(state.dark?'sun':'theme');
      break;
    case 'prev':case 'nextMonth':month.setMonth(month.getMonth()+(action==='prev'?-1:1));calendar();break;
    case 'lesson':commit(s=>s.day=Number(v));go('lesson');break;
    case 'task':go('task',v);break;
    case 'finish':
      commit(s=>{s.completed=s.completed.includes(s.day)?s.completed.filter(d=>d!==s.day):[...s.completed,s.day];});
      render();break;
    case 'newNote':case 'editNote':{
      const item=action==='editNote'?state.knowledge[Number(v)]:null;
      const choices=(key,items)=>items.length?`<details><summary>${t(key==='days'?'courses':'links')}</summary>
        ${items.map(([id,text])=>`<label class="choice"><input type="checkbox" name="${key}" value="${h(id)}" ${item?.[key].includes(id)?'checked':''}>${h(text)}</label>`).join('')}</details>`:'';
      show(action,input('title',true)+`<label>${t('type')}<select name="type">${options(pairs(Hub.topics),item?.type||'grammar')}</select></label>`+
        input('note',true,true)+choices('days',dayOptions())+choices('links',tasks.map(x=>[x.id,dayName(x.day)+' · '+x.title])),item?String(Number(v)):'');
      if(item)for(const k of ['title','note'])$('editor').elements.namedItem(k).value=item[k];
      break;
    }
    case 'create':case 'add':case 'feedback':edit(action,v);break;
    case 'cancel':modal.close();break;
    case 'remove':b.closest('fieldset').remove();break;
    case 'more':$('parts').insertAdjacentHTML('beforeend',part($('kind').value,true));break;
    case 'turn': {
      const next=document.querySelector('.question[hidden]');
      if(!next.previousElementSibling.querySelector('textarea').value.trim())throw Error('incomplete');
      next.hidden=false;animateIn(next);
      next.querySelector('textarea').focus();
      if(!document.querySelector('.question[hidden]')) {
        b.remove();$('answers').querySelectorAll('button').forEach(el=>el.hidden=false);
      }
      break;
    }
    case 'play':play();break;
    case 'stop':window.speechSynthesis?.cancel();break;
    case 'backWord':case 'forwardWord':{
      const run=wordRun(find(current));
      const next=run[run.findIndex(x=>x.id===current)+(action==='forwardWord'?1:-1)];
      if(next)go('task',next.id);
      break;
    }
    case 'edit':case 'removeSaved':case 'recover':case 'queue':{
      let id;
      commit(s=>{id=Hub.move(s,v,action==='removeSaved'?'remove':action);});
      if(action==='edit'){
        go('task',id);
        main.querySelector?.('textarea')?.focus();
      }else{
        render();notify(t(state.attempts.find(a=>a.id===v).status));
      }
      break;
    }
    case 'rate': {
      const [id,n]=v.split(':');
      const next=page==='reviews'?deck()[(card+1)%deck().length]?.id:null;
      commit(s=>Hub.rate(s,id,Number(n)));
      if(next)card=Math.max(0,deck().findIndex(x=>x.id===next));
      if(page==='reviews'){
        results();
        document.querySelector('.flip')?.focus({preventScroll:true});
        animateIn($('results'),4);
      }else render();
      notify(t(Hub.marks[Number(n)]));break;
    }
    case 'flip':flip(b);break;
    case 'previous':changeCard(-1);break;
    case 'next':changeCard(1);break;
    case 'queuePicked':{
      const ids=[...main.querySelectorAll('input[name=picked]:checked')].map(el=>el.value);
      if(!ids.length)throw Error('empty');
      commit(s=>ids.forEach(id=>Hub.move(s,id,'queue')));
      filters.status='pending';browse();break;
    }
    case 'queueSaved': {
      const ids=new Set(logs().filter(a=>a.status==='saved').map(a=>a.id));
      if(!ids.size)throw Error('empty');
      if(confirm(t('bulk')+' ('+ids.size+')?')){
        commit(s=>s.attempts.forEach(a=>{if(ids.has(a.id))a.status='pending';}));
        filters.status='pending';browse();
      }
      break;
    }
    case 'backup':download('backup',state);break;
    case 'stats':download('summary',Object.entries(totals()).map(([k,n])=>t(k)+'  '+n).join('\n'));break;
    case 'pack':
      if(!state.custom.length)throw Error('empty');
      download('lessons',{format:'practice-lessons/v1',lessons:pack(state.custom)});break;
    case 'exportQueue':download('feedback',Hub.exchange(state,tasks,logs().map(a=>a.id)));break;
    case 'restore':case 'importPack':case 'importQueue':loadFile(action);break;
  }
}
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(document.body.classList.contains('expanded')&&!e.target.closest('aside')){
    setDrawer(false,true);return;
  }
  if(b)try{dispatch(b.dataset.act,b.dataset.value,b);}catch(err){error(err);}
});
document.addEventListener('change',e=>{
  if(e.target.id==='lang') {
    lang=e.target.value;
    try{localStorage.setItem(key+':lang',lang);}catch{notify(t('storage'));}
    render();
  }
  if(e.target.id==='kind')fields();
});
document.addEventListener('input',e=>{
  const el=e.target;
  if(el.dataset.filter){
    filters[el.dataset.filter]=el.value;card=0;
    if(page==='inbox' && el.dataset.filter==='status') browse(); else results();
  }
  if(el.name==='answer') {
    try {
      const d=new FormData($('answers')).getAll('answer');
      commit(s=>s.drafts[current]=d);
      $('draft').textContent=t('draft');
    } catch(err){$('draft').textContent=t(err.message);error(err);}
  }
});
document.addEventListener('submit',e=>{
  e.preventDefault();
  try {
    if(e.target.id==='lookup') searchDictionary();
    else if(e.target.id==='editor') saveEdit(e.target);
    else if(e.target.id==='answers') {
      const answers=new FormData(e.target).getAll('answer');
      const pending=e.submitter?.name==='pending';
      commit(s=>Hub.submit(s,find(current),answers,pending));
      const x=find(current),run=wordRun(x),next=run[run.findIndex(w=>w.id===current)+1];
      if(next)go('task',next.id);else render();
      notify([t(pending?'pending':'saved'),x.type==='vocab'?x.title:'',x.type==='vocab'?x.meaning:''].filter(Boolean).join(' · '));
    }
  } catch(err){error(err);}
});
render();
