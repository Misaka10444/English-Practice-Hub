import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFile(join(root,p),'utf8');
const preview=process.argv.includes('--test');
const manifest=JSON.parse(await read(preview?'integration/hosting.example.json':'.openai/hosting.json'));
if(!preview&&(!manifest.project_id||manifest.project_id.trim()===''))throw Error('Register a new private Site first.');
if(manifest.d1!=='DB'||!manifest.capabilities?.includes('mcp')||manifest.static)throw Error('Expected a Worker with DB and MCP.');
const assets={};
for(const name of ['index.html','styles.css','app.js','languages.js','core.js','book.svg','library.svg']){
  const mime={html:'text/html',css:'text/css',js:'text/javascript',svg:'image/svg+xml'}[name.split('.').pop()];
  let text=await read('docs/'+name);
  if(name==='index.html') {
    text=text.replace("connect-src 'none'","connect-src 'self'").replace('<main id="main"',
      `<section hidden class="sync-bar"><span role="status" id="syncStatus"></span>
       <span id="refreshSlot"></span><span hidden id="syncActions"></span></section><main id="main"`);
    if(!text.includes('syncStatus')||!text.includes("connect-src 'self'"))throw Error('Unexpected shell.');
  }
  if(name==='app.js')text=(await read('integration/sync.js'))+'\n'+text;
  if(name==='languages.js'){
    const entries=(await read('integration/strings.txt')).trim().split(/\r?\n/).map(line=>{
      const [k,...values]=line.split('|');
      if(values.length!==5||values.some(v=>!v))throw Error('Missing translation: '+k);
      return [k,values];
    });
    text+=`\nObject.assign(labels,${JSON.stringify(Object.fromEntries(entries))});\n`;
  }
  if(name==='styles.css')text+=`
    :root{font-size:16px}
    .sync-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:6px 4%;background:var(--soft);font-size:.9rem}
    #refreshSlot{margin-left:auto}
    #syncActions button{margin:4px}
    #profile textarea{width:100%}
    .panel p{line-height:1.65}
  `;
  assets['/'+name]={mime,text};
}
const out=join(root,preview?'.test-build':'dist');
await mkdir(join(out,'server'),{recursive:true});
await mkdir(join(out,'.openai'),{recursive:true});
await cp(join(root,'drizzle'),join(out,'drizzle'),{recursive:true});
await writeFile(join(out,'.openai/hosting.json'),JSON.stringify(manifest,null,2));
const code=[`const assets=${JSON.stringify(assets)};`,assets['/core.js'].text,await read('integration/tools.js'),await read('integration/worker.js')].join('\n');
await writeFile(join(out,'server',preview?'index.mjs':'index.js'),code);
