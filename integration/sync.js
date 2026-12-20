// Only the integrated build includes this client. No journal data goes to localStorage.
window.hubSite=(()=>{
  let revision,owner,buffer=null,sending=false,timer,problem=false,refreshing=false,epoch=0;
  const endpoint='/api/journal';
  const status=key=>{ $('syncStatus').textContent=t(key); };
  const dirty=()=>Boolean(buffer||sending||problem);
  function fail() {
    problem=true;
    status('syncError');
    $('syncActions').hidden=false;
  }
  async function read() {
    const response=await fetch(endpoint,{cache:'no-store',credentials:'same-origin',redirect:'error'});
    if(!response.ok)throw Error('load');
    const data=await response.json();
    if(!data.owner||!Number.isInteger(data.revision))throw Error('load');
    Hub.validate(data.state);
    return data;
  }
  async function start() {
    try{
      const data=await read();
      owner=data.owner; revision=data.revision; state=data.state;
      $('syncStatus').parentElement.hidden=false;
      render();status('synced');
      window.addEventListener('focus',()=>refresh(false));
      window.addEventListener('beforeunload',e=>{
        if(dirty()){e.preventDefault();e.returnValue=true;}
      });
    }catch{
      main.innerHTML=`<p role="alert">${t('loadError')}</p>${btn('reload',t('reload'))}`;
    }
  }
  async function refresh(manual=true) {
    if(dirty()||modal.open||refreshing||document.activeElement?.closest?.('form'))return;
    refreshing=true;
    const when=epoch;
    try{
      const data=await read();
      if(data.owner!==owner){location.reload();return;}
      if(when!==epoch||dirty()||modal.open||document.activeElement?.closest?.('form'))return;
      if(data.revision!==revision) {
        state=data.state;
        revision=data.revision;
        if(page==='task'&&!Hub.exercises(state.custom).some(x=>x.id===current)||page==='lesson'&&!state.day)go('home');
        else render();
      }
      status('synced');
      if(manual)notify(t('synced'));
    }catch{if(!dirty())status('loadError');}
    finally{refreshing=false;}
  }
  function enqueue(raw,draft) {
    if(problem)throw Error('syncError');
    buffer=raw;
    epoch++;
    status('saving');
    clearTimeout(timer);
    timer=setTimeout(flush,draft?550:0);
  }
  async function flush() {
    if(sending||!buffer||problem)return;
    const raw=buffer;buffer=null;sending=true;
    try{
      const response=await fetch(endpoint,{method:'PUT',credentials:'same-origin',redirect:'error',
        headers:{'content-type':'application/json','x-study-client':'1'},
        body:JSON.stringify({owner,revision,state:JSON.parse(raw)})});
      if(!response.ok||(await response.json()).revision!==revision+1)throw Error('save');
      revision++;
    }catch{fail();}
    finally{
      sending=false;
      if(!problem){
        if(buffer)await flush();
        else status('synced');
      }
    }
  }
  function panel(){
    const profile=state.profile||{};
    return `<section class="panel"><h2>${t('profile')}</h2><p>${t('scope')}</p>
      <form id="profile">${['level','goal','language','guide'].map(k=>`<label>${t(k==='language'?'replyLanguage':k)}
      <textarea rows="${k==='guide'?4:1}" name="${k}" maxlength="4000">${h(profile[k])}</textarea></label>`).join('')}
      <footer><button class="primary">${t('save')}</button></footer></form></section>`;
  }
  function paint(){
    $('syncActions').innerHTML=btn('backup',t('backup'))+btn('reload',t('reload'));
    $('refreshSlot').innerHTML=btn('sync',t('refresh'),'link');
    status(problem?'syncError':dirty()?'saving':'synced');
  }
  return {start,refresh,enqueue,panel,paint,dirty};
})();
