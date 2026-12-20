const maxBytes=1_000_000;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const json=(value,status=200)=>Response.json(value,{status,headers});
const tooLarge=text=>new TextEncoder().encode(text).length>maxBytes;
function validateDocument(state) {
  Hub.validate(state);
  if(state.profile!==undefined)checkShape(objectOf(Object.fromEntries(preferences.map(k=>[k,stringField]))),state.profile);
  return state;
}
async function read(db,owner) {
  const row=await db.prepare('SELECT revision, document FROM journals WHERE owner = ?').bind(owner).first();
  return row?{revision:row.revision,state:validateDocument(JSON.parse(row.document))}:{revision:0,state:Hub.empty()};
}
async function save(db,owner,revision,state) {
  requireValue(Number.isSafeInteger(revision)&&revision>=0);
  const document=JSON.stringify(validateDocument(state));
  requireValue(!tooLarge(document),'Journal size limit reached. Export a backup.');
  // Both initial inserts and updates compare the expected version in SQLite.
  const stmt=revision===0
    ?db.prepare('INSERT INTO journals(owner,revision,document) VALUES (?,1,?) ON CONFLICT(owner) DO NOTHING').bind(owner,document)
    :db.prepare('UPDATE journals SET revision=revision+1, document=? WHERE owner=? AND revision=?').bind(document,owner,revision);
  const written=await stmt.run();
  requireValue(written.meta.changes===1,'Journal changed. Refresh before trying again.');
  return revision+1;
}
async function rpc(body,db,owner) {
  const id=body?.id??null;
  const success=result=>json({jsonrpc:'2.0',id,result});
  const failure=(code,message)=>json({jsonrpc:'2.0',id,error:{code,message}});
  if(body?.jsonrpc!=='2.0'||typeof body.method!=='string')return failure(-32600,'Invalid request');
  switch(body.method){
    case 'server/discover':
      return success({supportedVersions:['2026-07-28'],capabilities:{tools:{}}});
    case 'initialize': {
      const supported=['2025-03-26','2025-06-18','2025-11-25','2026-07-28'];
      return success({protocolVersion:supported.includes(body.params?.protocolVersion)?body.params.protocolVersion:'2026-07-28',
        capabilities:{tools:{}},serverInfo:{name:'English Practice Hub',version:'0.1.0'}});
    }
    case 'notifications/initialized':return new Response(null,{status:202,headers});
    case 'ping':return success({});
    case 'tools/list':return success({tools});
    case 'tools/call': {
      if(!owner)return failure(-32001,'Sign in to use study tools.');
      try{
        const {state,revision}=await read(db,owner);
        const {write,result}=executeTool(body.params?.name,body.params?.arguments??{},state,revision);
        if(write)await save(db,owner,revision,state);
        return success({content:[{type:'text',text:JSON.stringify(result)}]});
      }catch(e){
        return success({isError:true,content:[{type:'text',
          text:e instanceof RequestError?e.message:'Unable to complete this request. Check the journal and arguments.'}]});
      }
    }
    default:return failure(-32601,'Method not found');
  }
}
async function handle(req,env) {
  const url=new URL(req.url);
  const owner=req.headers.get('oai-authenticated-user-id');
  const route=url.pathname;
  if(route!=='/mcp'&&!owner)return json({error:'Sign in through the private Site.'},401);
  if(route==='/api/journal'&&req.method==='GET'){
    return json({...await read(env.DB,owner),owner});
  }
  if(route==='/api/journal'||route==='/mcp'){
    if(req.method!==(route==='/mcp'?'POST':'PUT'))return json({error:'Method not allowed'},405);
    const origin=req.headers.get('origin');
    if((origin&&origin!==url.origin)||(route==='/api/journal'&&(!origin||req.headers.get('x-study-client')!=='1'))){
      return json({error:'Forbidden'},403);
    }
    if(req.headers.get('content-type')?.split(';')[0].trim()!=='application/json')return json({error:'JSON required'},415);
    if(Number(req.headers.get('content-length'))>maxBytes+2048)return json({error:'Too large'},413);
    const raw=await req.text();
    if(tooLarge(raw)&&new TextEncoder().encode(raw).length>maxBytes+2048)return json({error:'Too large'},413);
    let body;
    try{body=JSON.parse(raw);}catch{return json({error:'Invalid JSON'},400);}
    if(route==='/mcp')return rpc(body,env.DB,owner);
    // The client echoes the identity from the last read to detect an account change.
    // Only the trusted gateway header determines the database key.
    if(body?.owner!==owner)return json({error:'Account changed'},403);
    try{
      return json({revision:await save(env.DB,owner,body.revision,body.state)});
    }catch(e){
      return json({error:e instanceof RequestError?e.message:'Invalid journal or write failure'},409);
    }
  }
  const file=assets[route==='/'?'/index.html':route];
  if(req.method!=='GET'||!file)return json({error:'Not found'},404);
  return new Response(file.text,{headers:{...headers,'Content-Type':file.mime+'; charset=utf-8'}});
}
export default {
  async fetch(request,env) {
    try{return await handle(request,env);}
    catch{return json({error:'Journal unavailable'},503);}
  }
};
