import {cookieLocale} from '../i18n/redirect.server';
import {randomToken,sha256} from '../music/security.server';
import {checkMarker,parseMarkerInput} from './markers';
import {issueSession,readSession,SESSION_MS} from './session.server';
import {d1Store,type InteractionStore,type D1Database} from './store.server';

export interface InteractionsEnv {
 INTERACTIONS_DB?:D1Database;INTERACTIONS_SESSION_KEY?:string;INTERACTIONS_RATE_SALT?:string;
 MUSIC_ORIGIN?:string;GITHUB_OAUTH_CLIENT_ID?:string;GITHUB_OAUTH_CLIENT_SECRET?:string;
 /** The numeric id of the one GitHub account that may edit. Ids, unlike login names, never change hands. */
 ADMIN_GITHUB_ID?:string;
}
export type InteractionPost={slug:string;sourceHash:string;paragraphs:readonly {anchor:string;text:string}[]};
export type InteractionDeps={store?:InteractionStore;post?:(slug:string)=>InteractionPost|undefined|Promise<InteractionPost|undefined>;now?:()=>number;fetch?:typeof fetch;
 /** Development only: log in without GitHub. Never set on the deployed Worker. */
 localAdmin?:boolean};

const READER='__Host-kn_reader',EDITOR='__Host-kn_editor',PENDING='__Host-kn_oauth',BODY_MAX=4096,LIKES_PER_MINUTE=20,MARKERS_PER_ARTICLE=200;
const LOGIN_MS=600_000,LOGINS_PER_MINUTE=10;
const base={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'};
const json=(data:unknown,status=200,extra:Record<string,string>={})=>new Response(JSON.stringify(data),{status,headers:{...base,'Content-Type':'application/json; charset=utf-8',...extra}});
const fail=(status:number,error:string)=>json({error},status);
const empty=(status:number,extra:Record<string,string>={})=>new Response(null,{status,headers:{...base,...extra}});
function cookie(request:Request,name:string){
 for(const part of (request.headers.get('Cookie')??'').split(';')){const i=part.indexOf('=');if(i>0&&part.slice(0,i).trim()===name)return part.slice(i+1).trim();}
 return null;
}
const editorCookie=(value:string,age:number)=>`${EDITOR}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`;
// Lax, because GitHub returns the browser with a top-level navigation from another site.
const pendingCookie=(value:string,age:number)=>`${PENDING}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
const refused=(request:Request,extra:string[]=[])=>{
 const headers=new Headers({...base,'Referrer-Policy':'no-referrer','Content-Type':'text/plain; charset=utf-8'});for(const c of extra)headers.append('Set-Cookie',c);
 const text=cookieLocale(request.headers.get('Cookie'))==='en'?'Could not sign in as administrator.':'管理者としてログインできませんでした。';
 return new Response(text,{status:403,headers});
};
const b64url=(bytes:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
const same=(a:string,b:string)=>{let diff=a.length^b.length;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i%Math.max(1,b.length));return diff===0;};
// Same-site paths only; an English page may send the visitor back to its `/en` twin.
const NEXT=/^(?:\/en)?\/knowdes(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)?$/;
const safeNext=(next:string|null)=>next==='/'||next==='/en'||(next!==null&&NEXT.test(next))?next:'/knowdes';
async function body(request:Request):Promise<{value:unknown}|Response>{
 if(!(request.headers.get('Content-Type')??'').toLowerCase().startsWith('application/json'))return fail(415,'json_required');
 const text=await request.text();
 if(new TextEncoder().encode(text).length>BODY_MAX)return fail(413,'too_large');
 try{return {value:JSON.parse(text)};}catch{return fail(400,'invalid_json');}
}

/**
 * Public reads need no identity. Likes are bound to a random browser cookie, markers to an editor
 * session that is only issued after GitHub confirms the caller is the one configured account.
 * Returns null for every path it does not own.
 */
export async function handleInteractions(request:Request,env:InteractionsEnv,deps:InteractionDeps={}):Promise<Response|null>{
 // A storage failure must look like "unknown" to the page, never like zero and never like an HTML error.
 try{return await route(request,env,deps);}catch{return fail(503,'unavailable');}
}
async function route(request:Request,env:InteractionsEnv,deps:InteractionDeps):Promise<Response|null>{
 const url=new URL(request.url),now=(deps.now??Date.now)();
 const auth=/^\/auth\/admin\/(login|callback|logout)$/.exec(url.pathname);
 const api=/^\/api\/article\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(interactions|like|markers)(?:\/([\w-]{1,64}))?$/.exec(url.pathname);
 if(!auth&&!api)return null;
 const store=deps.store??(env.INTERACTIONS_DB?d1Store(env.INTERACTIONS_DB):undefined);
 const key=env.INTERACTIONS_SESSION_KEY,salt=env.INTERACTIONS_RATE_SALT,origin=env.MUSIC_ORIGIN;
 if(!store||!key||key.length<32||!salt||salt.length<16||!origin||url.origin!==origin)return fail(503,'unavailable');
 const parsedId=/^[1-9]\d{0,15}$/.test(env.ADMIN_GITHUB_ID??'')?Number(env.ADMIN_GITHUB_ID):NaN,adminId=Number.isSafeInteger(parsedId)?parsedId:null;
 const subject=adminId===null?undefined:`github:${adminId}`;
 const sameOrigin=request.headers.get('Origin')===origin;
 const editor=()=>readSession(key,cookie(request,EDITOR),subject,now);
 const minute=Math.floor(now/60_000),address=request.headers.get('CF-Connecting-IP')??'unknown';

 if(auth){
  const step=auth[1];
  if(step==='logout'){
   if(request.method!=='POST')return fail(405,'method');
   if(!sameOrigin||!await editor())return fail(403,'forbidden');
   return empty(204,{'Set-Cookie':editorCookie('',0)});
  }
  if(request.method!=='GET')return fail(405,'method');
  const client=env.GITHUB_OAUTH_CLIENT_ID,secret=env.GITHUB_OAUTH_CLIENT_SECRET,callback=`${origin}/auth/admin/callback`;
  if(!subject||(!deps.localAdmin&&(!client||!secret)))return fail(503,'unavailable');
  if(!await store.hit(await sha256(`${salt}\nlogin\n${address}\n${minute}`),LOGINS_PER_MINUTE,(minute+1)*60_000,now))return fail(429,'slow_down');
  if(step==='login'){
   const next=safeNext(url.searchParams.get('next'));
   if(await editor())return empty(303,{Location:next});
   if(deps.localAdmin)return empty(303,{Location:next,'Set-Cookie':editorCookie(await issueSession(key,subject,now),SESSION_MS/1000)});
   const state=randomToken(),verifier=randomToken()+randomToken();
   const to=new URL('https://github.com/login/oauth/authorize');
   to.search=new URLSearchParams({client_id:client!,redirect_uri:callback,state,scope:'',allow_signup:'false',code_challenge:b64url(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))),code_challenge_method:'S256'}).toString();
   return empty(302,{'Referrer-Policy':'no-referrer',Location:to.toString(),'Set-Cookie':pendingCookie(`${now+LOGIN_MS}.${state}.${verifier}.${b64url(new TextEncoder().encode(next).buffer as ArrayBuffer)}`,LOGIN_MS/1000)});
  }
  // Callback. Whatever happens, the one-time cookie is spent, and nothing but full success opens a session.
  const clear=[pendingCookie('',0)];
  const pending=/^(\d{1,16})\.([\w-]{43})\.([\w-]{86})\.([\w-]{1,200})$/.exec(cookie(request,PENDING)??'');
  const code=url.searchParams.get('code'),state=url.searchParams.get('state');
  if(deps.localAdmin||!pending||Number(pending[1])<=now||Number(pending[1])>now+LOGIN_MS||!state||!same(state,pending[2])||url.searchParams.has('error')||!code||code.length>200)return refused(request,clear);
  let next:string;
  try{next=safeNext(new TextDecoder().decode(Uint8Array.from(atob(pending[4].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));}catch{return refused(request,clear);}
  if(pending[4]!==b64url(new TextEncoder().encode(next).buffer as ArrayBuffer))return refused(request,clear);
  // GitHub gets a few seconds; a slow or failing GitHub means no login, never a hanging request.
  const raw=deps.fetch??fetch,call=(input:string,init:RequestInit)=>raw(input,{...init,signal:AbortSignal.timeout(8000)});
  try{
   const exchanged=await call('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded','User-Agent':'knowdes-admin-login'},
    body:new URLSearchParams({client_id:client!,client_secret:secret!,code,redirect_uri:callback,code_verifier:pending[3]}).toString()});
   if(!exchanged.ok)return refused(request,clear);
   const granted=await exchanged.json() as {access_token?:unknown;token_type?:unknown};
   if(typeof granted.access_token!=='string'||!granted.access_token||typeof granted.token_type!=='string'||granted.token_type.toLowerCase()!=='bearer')return refused(request,clear);
   const token=granted.access_token;
   const who=await call('https://api.github.com/user',{headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token}`,'X-GitHub-Api-Version':'2022-11-28','User-Agent':'knowdes-admin-login'}});
   const user=who.ok?await who.json() as {id?:unknown;type?:unknown}:null;
   // The token has served its purpose: revoke it. It is never stored, logged or sent to the browser.
   try{await call(`https://api.github.com/applications/${encodeURIComponent(client!)}/token`,{method:'DELETE',headers:{Accept:'application/vnd.github+json',Authorization:`Basic ${btoa(`${client}:${secret}`)}`,'Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28','User-Agent':'knowdes-admin-login'},body:JSON.stringify({access_token:token})});}catch{/* best effort */}
   if(!user||typeof user.id!=='number'||user.id!==adminId||user.type!=='User')return refused(request,clear);
  }catch{return refused(request,clear);}
  const headers=new Headers({...base,'Referrer-Policy':'no-referrer',Location:next});
  headers.append('Set-Cookie',editorCookie(await issueSession(key,subject,now),SESSION_MS/1000));headers.append('Set-Cookie',clear[0]);
  return new Response(null,{status:303,headers});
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

/**
 * Whether this request carries a valid editor session for the configured owner. Same check as the marker API:
 * HMAC over the owner's GitHub id with the session key; nothing in the cookie names who the owner is.
 */
export async function isAdminRequest(request:Request,env:InteractionsEnv,now=Date.now()):Promise<boolean>{
 const key=env.INTERACTIONS_SESSION_KEY;
 const parsedId=/^[1-9]\d{0,15}$/.test(env.ADMIN_GITHUB_ID??'')?Number(env.ADMIN_GITHUB_ID):NaN;
 if(!key||key.length<32||!Number.isSafeInteger(parsedId))return false;
 return readSession(key,cookie(request,EDITOR),`github:${parsedId}`,now);
}
