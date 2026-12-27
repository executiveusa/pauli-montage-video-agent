// Private Sites adapter; all project state and permission decisions stay in Montage.
const ORIGINS = Object.freeze({
 staging:'https://montage-staging.2.25.241.209.sslip.io',
 production:'https://montage.2.25.241.209.sslip.io'
});
const ACTIONS = new Set([
 'capabilities.list','capabilities.describe','system.health','system.version',
 'project.list','project.get','project.validate','project.create','timeline.get','timeline.replace',
 'asset.list','asset.get','icm.artifact.resolve','icm.context.compile','icm.run.get','icm.stage.get',
 'prompt.list','prompt.get','prompt.compile','workflow.list','workflow.get','workflow.compile',
 'provider.list','provider.get','provider.request.plan','provider.request.status','provider.request.result'
]);
const EDITS = new Set(['project.create','timeline.replace']);
function config(env){
 const mode=env.MONTAGE_STUDIO_ENVIRONMENT||'staging';
 if(!Object.hasOwn(ORIGINS,mode))return null;
 return {mode,origin:ORIGINS[mode],token:mode==='production'?env.MONTAGE_PRODUCTION_TOKEN:env.MONTAGE_STUDIO_TOKEN};
}
const isOwner=(request,env)=>Boolean(request.headers.get('oai-authenticated-user-id')&&env.MONTAGE_OWNER_EMAIL&&request.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.MONTAGE_OWNER_EMAIL.toLowerCase());
const isToken=t=>typeof t==='string'&&/^[A-Za-z0-9._~-]{32,8192}$/.test(t);
const status=(request,env)=>{
 const c=config(env),owner=isOwner(request,env);
 return {plugin:'Montage Studio Agent',workspace:c?.mode??'invalid',studioOrigin:c?.origin??null,authenticated:!!request.headers.get('oai-authenticated-user-id'),ownerBindingConfigured:!!env.MONTAGE_OWNER_EMAIL,ownerAuthorized:owner,tokenConfigured:owner&&isToken(c?.token),studioConnected:null,paidActionsEnabled:false,configuration:!c?'Invalid environment; no requests sent.':!owner?'Private owner binding required.':isToken(c.token)?'A dedicated token is configured; live discovery still required.':'Dedicated scoped token required in private hosted settings.',sourcePreservation:'Originals and projects remain in the existing Studio.'};
};

const schema = properties => ({type:'object',properties,additionalProperties:false});
const string = {type:'string'};
const tools = [
 {name:'montage_connection_status',description:'Check this private plugin connection and whether an owner-scoped Studio token has been configured. Does not read projects.',inputSchema:schema({}),annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}},
 {name:'montage_capabilities',description:'Discover the connected Montage actions and their actual readiness.',inputSchema:schema({}),annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}},
 {name:'montage_describe_action',description:'Read action input, scope, approval and idempotency requirements before calling it.',inputSchema:{...schema({action_id:string}),required:['action_id']},annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}},
 {name:'montage_projects',description:'List projects in the workspace authorized by the configured token.',inputSchema:schema({}),annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}},
 {name:'montage_action',description:'Invoke an existing Montage action. Describe its contract first. Obtain explicit human approval before approved=true. Use stable idempotency keys for mutations/retries. May edit, render or incur provider charges under the backend approval contract.',inputSchema:{...schema({action_id:string,input:{type:'object'},approved:{type:'boolean',default:false},idempotency_key:string}),required:['action_id','input']},annotations:{readOnlyHint:false,destructiveHint:true,openWorldHint:true}}
];
const json = (value,status=200) => Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const content = (value,isError=false) => ({content:[{type:'text',text:JSON.stringify(value)}],isError});
export async function runTool(name,args,request,env,fetcher=fetch){
 const user=request.headers.get('oai-authenticated-user-id');
 if(!user) return content({error:'authentication_required',message:'Open this private plugin through your signed-in ChatGPT account.'},true);
 if(name==='montage_connection_status') return content(status(request,env));
 if(!isOwner(request,env)) return content({error:'owner_binding_required',message:'Configure verified owner binding before accessing a Studio workspace.'},true);
 const c=config(env);
 if(!c)return content({error:'invalid_environment'},true);
 const token=c.token;
 if(!isToken(token)) return content({error:'studio_connection_required',message:'Configure a dedicated scoped token in private hosted settings. No credentials belong in chat.'},true);
 let action,input={},approved=false,idempotency_key;
 if(name==='montage_capabilities') action='capabilities.list';
 else if(name==='montage_describe_action'){action='capabilities.describe';input={actionId:args.action_id};}
 else if(name==='montage_projects') action='project.list';
 else if(name==='montage_action'){action=args.action_id;input=args.input;approved=args.approved??false;idempotency_key=args.idempotency_key;}
 else return content({error:'unknown_tool'},true);
 if(!/^[a-z][a-z0-9_-]*(?:\.[a-z][a-z0-9_-]*)+$/.test(action??'') || !input || typeof input!=='object' || Array.isArray(input) || 'tenantId' in input || 'tenant_id' in input || typeof approved!=='boolean' || (idempotency_key!==undefined && (typeof idempotency_key!=='string'||idempotency_key.length>200))) return content({error:'invalid_request'},true);
 if(!ACTIONS.has(action))return content({error:'action_not_enabled',message:'This private connection allows selected project, timeline and planning actions only. No spending, credential management, publishing or external-source mutations.'},true);
 if(EDITS.has(action)&&(!idempotency_key||!approved))return content({error:'explicit_approval_and_idempotency_required'},true);
 if(approved&&!EDITS.has(action))return content({error:'approval_not_applicable'},true);
 try{
  const response=await fetcher(`${c.origin}/api/studio/actions/${encodeURIComponent(action)}`,{method:'POST',headers:{'content-type':'application/json',cookie:`yappy_studio_session=${token}`},body:JSON.stringify({input,approved,...(idempotency_key?{idempotency_key}:{})}),redirect:'error',signal:AbortSignal.timeout(8000),cache:'no-store'});
  if(!response.ok) return content({error:response.status===401?'authentication_required':response.status===403?'authorization_denied':'studio_action_failed',status:response.status,message:'Inspect the action contract and current saved state before retrying. Reuse the same idempotency key after an uncertain mutation.'},true);
  return content(await response.json());
 }catch{return content({error:'studio_unavailable',message:'The existing Studio gateway did not complete the request. Inspect state before retrying; keep the same idempotency key.'},true);}
}
const page = (state)=>`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Montage Studio Agent</title><style>
:root{color-scheme:dark;--ink:#f6f3e9;--muted:#bcbab2;--line:#343431;--panel:#1a1a19;--lime:#d4f188}*{box-sizing:border-box}body{margin:0;background:#101011;color:var(--ink);font:16px/1.5 system-ui,sans-serif}main{max-width:1160px;margin:auto;padding:clamp(24px,5vw,64px)}header{display:flex;justify-content:space-between;gap:16px;align-items:center;border-bottom:1px solid var(--line);padding:0 0 18px}header strong{letter-spacing:.14em}header span{color:var(--muted)}.hero{padding:76px 0 44px;display:grid;grid-template-columns:1.55fr 1fr;gap:40px;align-items:center}h1{font-size:clamp(48px,7vw,94px);line-height:.93;letter-spacing:-.07em;margin:12px 0 24px}h2{font-size:28px;letter-spacing:-.035em;margin:0 0 6px}p{color:var(--muted);max-width:65ch}.label{font-size:14px;letter-spacing:.1em;text-transform:uppercase;color:var(--lime)}.panel{border:1px solid var(--line);border-radius:18px;background:var(--panel);padding:24px}.screen{width:100%;aspect-ratio:16/9;background:linear-gradient(135deg,#171e1b,#303b2e 55%,#57653c);border:1px solid #475145;border-radius:8px;display:grid;place-items:center;font-size:clamp(18px,3vw,32px);font-weight:700;letter-spacing:-.05em}.track{display:flex;gap:4px;margin-top:12px;height:14px}.track i{background:#69998f;border-radius:2px;flex:1}.track i:nth-child(2){flex:2;background:#b0ca72}.track i:nth-child(3){background:#a47f62}.track:nth-of-type(2) i{background:#5d626d}.track:nth-of-type(2) i:nth-child(1){flex:3}.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.grid article{min-height:190px}a{color:var(--ink);text-decoration:none;border-bottom:1px solid var(--muted)}a:focus-visible{outline:2px solid var(--lime);outline-offset:4px}.button{display:inline-block;background:var(--lime);color:#161811;font-weight:700;padding:13px 20px;border-radius:8px;margin-top:8px;border:none}.strip{display:flex;flex-wrap:wrap;gap:14px;justify-content:space-between;background:#20251c;border:1px solid #394133;border-radius:12px;padding:16px;margin:16px 0 40px}.strip b{color:var(--lime)}.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.steps div{border-top:1px solid var(--line);padding-top:14px}.steps strong{display:block}footer{border-top:1px solid var(--line);margin-top:40px;padding-top:18px;color:var(--muted)}@media(max-width:760px){.hero{grid-template-columns:1fr;padding-top:42px}.grid,.steps{grid-template-columns:1fr 1fr}.panel{padding:18px}}@media(max-width:450px){.grid,.steps{grid-template-columns:1fr}header{align-items:flex-start;flex-direction:column}}
</style><main><header><strong>MONTAGE / MACS</strong><span>Private production control</span></header>
<section class="hero"><div><div class="label">One studio · many agents</div><h1>From source<br>to screen.</h1><p>Bring an idea, footage, or a repository. ChatGPT, Hermes and other authorized agents use the same Montage projects, pipeline, and delivery checks.</p>${state.studioOrigin?`<a class="button" href="${state.studioOrigin}/sign-in" rel="noreferrer">Open ${state.workspace} studio</a>`:''}</div><div class="panel" aria-label="Illustration of a Montage editing timeline"><div class="screen">MONTAGE</div><div class="track"><i></i><i></i><i></i></div><div class="track"><i></i><i></i><i></i></div><p>Illustrative timeline · not a live project</p></div></section>
<div class="strip" role="status"><span>Workspace: <b>${state.workspace}</b></span><span>Connection: <b>${state.tokenConfigured?'Token configured · live check required':'Setup required'}</b></span><span>Paid actions: <b>Off</b></span></div>
<h2>Choose a production workflow</h2><p>Ask your agent for one of these outcomes. It selects the existing pipeline before running tools.</p>
<section class="grid"><article class="panel"><div class="label">01 · Edit</div><h2>Footage &amp; shorts</h2><p>Interviews, podcasts, documentaries, clips, captioning and vertical versions.</p></article><article class="panel"><div class="label">02 · Motion</div><h2>Design in motion</h2><p>Explainers, brand motion, screen demos, animation, and timeline graphics.</p></article><article class="panel"><div class="label">03 · Story</div><h2>Cinematic shots</h2><p>Script, storyboard, shot continuity, local generation or optional approved Google Flow handoff.</p></article></section>
<section style="margin-top:38px"><h2>One repeatable way to work</h2><div class="steps"><div><strong>Intake</strong><p>Confirm repo, assets, rights, budget.</p></div><div><strong>Plan</strong><p>Read pipeline and live capabilities.</p></div><div><strong>Create</strong><p>Local first. Approve changes.</p></div><div><strong>Verify</strong><p>Check outputs, return receipts.</p></div></div></section>
<section class="panel"><div class="label">Google Flow &amp; Antigravity</div><h2>Use the free lane when available.</h2><p>Prepare a shot list, then check the actual signed-in Flow credit balance and model cost before an owner-authorized browser handoff. Import only exported, authorized results. No Flow API connection or free generations are asserted. No automatic purchase or paid fallback.</p><a href="https://support.google.com/flow/answer/16526234" rel="noreferrer">Google Flow credit guide</a> · <a href="https://antigravity.google/docs/browser/" rel="noreferrer">Antigravity browser guide</a></section>
<footer>ChatGPT: use Montage Studio Agent. Other agents: use the existing scoped MCP or local pipeline contract once authenticated. No public sharing, account-wide token or paid rendering.</footer></main></html>`;
export default {async fetch(request,env){
 const path=new URL(request.url).pathname;
 if(path==='/mcp' && request.method==='POST'){
  if(Number(request.headers.get('content-length')||0)>1048576) return json({error:'request_too_large'},413);
  let body;try{
   const reader=request.body?.getReader();const chunks=[];let size=0;
   if(reader){while(true){const {value,done}=await reader.read();if(done)break;size+=value.byteLength;if(size>1048576){await reader.cancel();return json({error:'request_too_large'},413);}chunks.push(value);}}
   const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
   body=JSON.parse(new TextDecoder().decode(bytes));
  }catch{return json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Invalid JSON'}},400);}
  const id=body?.id??null;
  if(body?.method==='notifications/initialized' && body?.jsonrpc==='2.0' && body.id===undefined)return new Response(null,{status:202});
  if(!(typeof id==='string'||(typeof id==='number'&&Number.isFinite(id))))return json({jsonrpc:'2.0',id:null,error:{code:-32600,message:'A request requires a string or finite numeric ID'}},400);
  if(body?.jsonrpc!=='2.0')return json({jsonrpc:'2.0',id,error:{code:-32600,message:'Invalid request'}},400);
  let result;
  if(body.method==='server/discover')result={supportedVersions:['2026-07-28'],capabilities:{tools:{}}};
  else if(body.method==='initialize')result={protocolVersion:'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'montage-studio-agent',version:'0.1.0'}};
  else if(body.method==='notifications/initialized')return new Response(null,{status:202});
  else if(body.method==='tools/list')result={tools};
  else if(body.method==='tools/call')result=await runTool(body.params?.name,body.params?.arguments??{},request,env);
  else return json({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}},404);
  return json({jsonrpc:'2.0',id,result});
 }
 if(path==='/' && request.method==='GET')return new Response(page(status(request,env)),{headers:{'content-type':'text/html; charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' https://chatgpt.com"}});
 return new Response('Not found',{status:404});
}};
