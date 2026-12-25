'use strict';
// CI uses a disposable Chrome profile, an ephemeral loopback port, and synthetic lessons.
const test=require('node:test');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const exec=require('node:util').promisify(require('node:child_process').execFile);

function checkPage(){
  try{
    const w=document.querySelector('iframe').contentWindow, d=w.document;
    const find=s=>d.querySelector(s);
    const click=act=>find('[data-act="'+act+'"]').click();
    const check=(value,name)=>{if(!value)throw Error(name);};
    const root=d.documentElement;
    check(root.lang==='en-US','default language');
    for(const option of find('#lang').options){
      const picker=find('#lang');
      picker.value=option.value;
      picker.dispatchEvent(new w.Event('change',{bubbles:true}));
      check(root.scrollWidth<=root.clientWidth,'overflow in '+root.lang);
    }
    click('theme');
    check(root.classList.contains('dark'),'theme');
    if(w.innerWidth<=920){
      click('menu');
      check(find('#workspace').inert&&!find('#sidebar').inert,'drawer opened');
      click('dismiss');
      check(!find('#workspace').inert&&find('#sidebar').inert,'drawer closed');
    }
    click('ambient');
    check(w.getComputedStyle(find('.hero'),'::before').animationName==='none','pause');
    click('create');
    check(find('dialog').open,'editor opened');
    click('cancel');
    check(!find('dialog').open,'editor closed');
    w.commit(s=>{
      s.day=1;
      const items=['A','B'].map(title=>({title,type:'vocab',meaning:'example',ipa:'',context:'',
        note:'',script:'',prompts:['prompt'],models:['']}));
      s.custom.push({title:'Test',scene:'',level:'',goal:'',items});
    });
    w.go('reviews');
    click('flip');
    check(!find('#rating').hidden&&find('#solution').getAttribute('aria-hidden')==='false','revealed');
    check(w.getComputedStyle(find('.sheet')).transform!=='none','rotated');
    find('.flip').dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,key:'ArrowRight'}));
    check(find('.front strong').textContent==='B'&&find('#rating').hidden,'next card');
    for(const [type,x] of [['pointerdown',40],['pointerup',170]]){
      find('.flip').dispatchEvent(new w.PointerEvent(type,{pointerType:'touch',isPrimary:true,
        pointerId:1,clientX:x,clientY:80,bubbles:true}));
    }
    check(find('.front strong').textContent==='A','swipe back');
    check(root.scrollWidth<=root.clientWidth,'card overflow');
    w.go('task','d1-t1');
    const submit=name=>{
      const box=find('textarea[name=answer]');
      box.value='A short example.';
      box.dispatchEvent(new w.Event('input',{bubbles:true}));
      find('button[name='+name+']').click();
    };
    submit('saveOnly');
    check(find('.task-panel h1').textContent==='B','word navigation');
    submit('pending');
    w.go('inbox');
    find('.record summary').click();
    click('edit');
    check(find('textarea[name=answer]').value==='A short example.','withdraw and edit');
    for(const page of ['knowledge','activities','vocab','mistakes','inbox']){
      w.go(page);
      check(root.scrollWidth<=root.clientWidth,'overflow in '+page);
    }
    document.body.textContent='BROWSER_OK';
  }catch(e){document.body.textContent=String(e.stack||e);}
}

test('browser interactions at phone and desktop widths',{
  skip:process.env.GITHUB_ACTIONS!=='true'||process.platform!=='linux'
},async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'hub-ui-'));
  const server=http.createServer((req,res)=>{
    if(req.url==='/'||req.url==='/wide'){
      const width=req.url==='/'?360:1280;
      res.setHeader('Content-Type','text/html; charset=utf-8');
      return res.end(`<!doctype html><body><script>window.onload=${checkPage.toString()}</script>
        <iframe width="${width}" height="810" src="/index.html"></iframe>`);
    }
    const file=req.url.slice(1);
    if(!/^[a-z]+\.(html|js|css|svg)$/.test(file))return res.writeHead(404).end();
    const target=path.join(__dirname,'../docs',file);
    if(!fs.existsSync(target))return res.writeHead(404).end();
    res.setHeader('Content-Type',({html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml'})[file.split('.')[1]]+'; charset=utf-8');
    res.end(fs.readFileSync(target));
  });
  t.after(()=>{server.close();fs.rmSync(dir,{recursive:true,force:true,maxRetries:3});});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  for(const size of ['','wide']){
    const {stdout}=await exec('google-chrome',['--headless','--disable-background-networking',
      '--no-first-run','--user-data-dir='+path.join(dir,size||'small'),'--dump-dom',
      'http://127.0.0.1:'+server.address().port+'/'+size],{timeout:30000});
    assert.match(stdout,/<body>BROWSER_OK<\/body>/);
  }
});
