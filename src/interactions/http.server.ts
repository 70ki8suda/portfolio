import {createOwnerVerifier,randomToken,sha256} from '../music/security.server';
import {checkMarker,parseMarkerInput} from './markers';
import {issueSession,readSession,SESSION_MS} from './session.server';
import {d1Store,type InteractionStore,type D1Database} from './store.server';

export interface InteractionsEnv {
 INTERACTIONS_DB?:D1Database;INTERACTIONS_SESSION_KEY?:string;INTERACTIONS_RATE_SALT?:string;
 MUSIC_ORIGIN?:string;MUSIC_ACCESS_ISSUER?:string;MUSIC_ACCESS_AUD?:string;MUSIC_OWNER_SUB?:string;
}
export type InteractionPost={slug:string;sourceHash:string;paragraphs:readonly {anchor:string;text:string}[]};
export type InteractionDeps={store?:InteractionStore;post?:(slug:string)=>InteractionPost|undefined|Promise<InteractionPost|undefined>;verify?:(token:string|null)=>Promise<string|null>;now?:()=>number};

const READER='__Host-kn_reader',EDITOR='__Host-kn_editor',BODY_MAX=4096,LIKES_PER_MINUTE=20,MARKERS_PER_ARTICLE=200;
const base={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(data:unknown,status=200,extra:Record<string,string>={})=>new Response(JSON.stringify(data),{status,headers:{...base,'Content-Type':'application/json; charset=utf-8',...extra}});
const fail=(status:number,error:string)=>json({error},status);
const empty=(status:number,extra:Record<string,string>={})=>new Response(null,{status,headers:{...base,...extra}});
function cookie(request:Request,name:string){
 for(const part of (request.headers.get('Cookie')??'').split(';')){const i=part.indexOf('=');if(i>0&&part.slice(0,i).trim()===name)return part.slice(i+1).trim();}
 return null;
}
const verifiers=new WeakMap<InteractionsEnv,(token:string|null)=>Promise<string|null>>();
async function body(request:Request):Promise<{value:unknown}|Response>{
 if(!(request.headers.get('Content-Type')??'').toLowerCase().startsWith('application/json'))return fail(415,'json_required');
 const text=await request.text();
 if(new TextEncoder().encode(text).length>BODY_MAX)return fail(413,'too_large');
 try{return {value:JSON.parse(text)};}catch{return fail(400,'invalid_json');}
}

/**
 * Public reads need no identity. Likes are bound to a random browser cookie, markers to an editor
 * session that is only issued after the Access assertion verifies for the configured owner.
 * Returns null for every path it does not own.
 */
export async function handleInteractions(request:Request,env:InteractionsEnv,deps:InteractionDeps={}):Promise<Response|null>{
 // A storage failure must look like "unknown" to the page, never like zero and never like an HTML error.
 try{return await route(request,env,deps);}catch{return fail(503,'unavailable');}
}
async function route(request:Request,env:InteractionsEnv,deps:InteractionDeps):Promise<Response|null>{
 const url=new URL(request.url),now=(deps.now??Date.now)();
 const session=/^\/admin\/music\/editor-session(\/end)?$/.exec(url.pathname);
 const api=/^\/api\/article\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(interactions|like|markers)(?:\/([\w-]{1,64}))?$/.exec(url.pathname);
 if(!session&&!api)return null;
 const store=deps.store??(env.INTERACTIONS_DB?d1Store(env.INTERACTIONS_DB):undefined);
 const key=env.INTERACTIONS_SESSION_KEY,salt=env.INTERACTIONS_RATE_SALT,origin=env.MUSIC_ORIGIN,owner=env.MUSIC_OWNER_SUB;
 if(!store||!key||key.length<32||!salt||salt.length<16||!origin||!owner||url.origin!==origin)return fail(503,'unavailable');
 const sameOrigin=request.headers.get('Origin')===origin;
 const editor=()=>readSession(key,cookie(request,EDITOR),owner,now);

 if(session){
  if(session[1]){
   if(request.method!=='POST')return fail(405,'method');
   if(!sameOrigin||!await editor())return fail(403,'forbidden');
   return empty(204,{'Set-Cookie':`${EDITOR}=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict`});
  }
  if(request.method!=='GET')return fail(405,'method');
  let verify=deps.verify??verifiers.get(env);
  if(!verify){verify=createOwnerVerifier({issuer:env.MUSIC_ACCESS_ISSUER,audience:env.MUSIC_ACCESS_AUD,subject:owner});verifiers.set(env,verify);}
  if(await verify(request.headers.get('Cf-Access-Jwt-Assertion'))!==owner)return fail(403,'forbidden');
  const next=url.searchParams.get('next')??'';
  const location=/^\/knowdes\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(next)?next:'/knowdes';
  return empty(303,{Location:location,'Set-Cookie':`${EDITOR}=${await issueSession(key,owner,now)}; Path=/; Max-Age=${SESSION_MS/1000}; Secure; HttpOnly; SameSite=Strict`});
 }

 const [,slug,resource,id]=api!;
 const post=await deps.post?.(slug);
 if(!post)return fail(404,'not_found');
 const reader=cookie(request,READER),known=reader&&/^[\w-]{43}$/.test(reader)?reader:null;

 if(resource==='interactions'&&!id){
  if(request.method!=='GET')return fail(405,'method');
  const [state,all,admin]=await Promise.all([store.likeState(slug,known?await sha256(known):null),store.markers(slug),editor()]);
  const placed=all.filter(m=>checkMarker(m,post.paragraphs));
  return json({likes:state.likes,liked:state.liked,markers:placed.map(({id,anchor,start,end,quote,prefix,suffix})=>({id,anchor,start,end,quote,prefix,suffix})),admin,...(admin&&placed.length!==all.length?{unplaced:all.length-placed.length}:{})});
 }
 if(resource==='like'&&!id){
  if(request.method!=='PUT')return fail(405,'method');
  if(!sameOrigin)return fail(403,'forbidden');
  const parsed=await body(request);if(parsed instanceof Response)return parsed;
  const v=parsed.value as {liked?:unknown}|null;
  if(!v||typeof v!=='object'||Array.isArray(v)||typeof v.liked!=='boolean'||Object.keys(v).length!==1)return fail(400,'invalid');
  const minute=Math.floor(now/60_000),address=request.headers.get('CF-Connecting-IP')??'unknown';
  if(!await store.hit(await sha256(`${salt}\n${address}\n${minute}`),LIKES_PER_MINUTE,(minute+1)*60_000,now))return fail(429,'slow_down');
  if(!v.liked&&!known){const state=await store.likeState(slug,null);return json({likes:state.likes,liked:false});}
  const token=known??randomToken();
  const likes=await store.setLike(slug,await sha256(token),v.liked,now);
  return json({likes,liked:v.liked},200,known?{}:{'Set-Cookie':`${READER}=${token}; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax`});
 }
 if(resource==='markers'){
  if(request.method!==(id?'DELETE':'POST'))return fail(405,'method');
  if(!sameOrigin||!await editor())return fail(403,'forbidden');
  if(id){await store.removeMarker(slug,id);return empty(204);}
  const parsed=await body(request);if(parsed instanceof Response)return parsed;
  const input=parseMarkerInput(parsed.value);if(!input)return fail(400,'invalid');
  if(!checkMarker(input,post.paragraphs))return fail(422,'text_changed');
  const existing=await store.markers(slug);
  const same=existing.find(m=>m.anchor===input.anchor&&m.start===input.start&&m.end===input.end);
  if(!same&&existing.length>=MARKERS_PER_ARTICLE)return fail(409,'too_many');
  const saved=same??await store.addMarker({id:randomToken().slice(0,22),slug,...input,sourceHash:post.sourceHash,createdAt:now});
  const {id:markerId,anchor,start,end,quote,prefix,suffix}=saved;
  return json({marker:{id:markerId,anchor,start,end,quote,prefix,suffix}},201);
 }
 return fail(404,'not_found');
}
