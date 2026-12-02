import {describe,expect,it} from 'vitest';
import {handleInteractions,type InteractionsEnv} from './http.server';
import {issueSession,readSession} from './session.server';
import {checkMarker,markerContext} from './markers';
import {renderedParagraphs} from './post.server';
import {memoryStore} from './store.server';

const origin='https://70ki8suda.com',key='k'.repeat(43),adminId=24717695,subject=`github:${adminId}`;
const env:InteractionsEnv={INTERACTIONS_SESSION_KEY:key,INTERACTIONS_RATE_SALT:'rate-salt-for-tests-only',MUSIC_ORIGIN:origin,GITHUB_OAUTH_CLIENT_ID:'client-id',GITHUB_OAUTH_CLIENT_SECRET:'client-secret',ADMIN_GITHUB_ID:String(adminId)};
const text='ブラフは、強い手を持ったときの備えである。そして頻度の話が続く。';
const paragraphs=[{anchor:'p-0123456789abcdef',text},{anchor:'p-fedcba9876543210',text:'別の段落。'}];
const post=(slug:string)=>slug==='game'?{slug,sourceHash:'hash-1',paragraphs}:undefined;
function setup(now=1_000_000){
 const store=memoryStore(),clock={now};
 const call=(path:string,init:RequestInit&{cookie?:string;ip?:string}={})=>{
  const headers=new Headers(init.headers);if(init.cookie)headers.set('Cookie',init.cookie);headers.set('CF-Connecting-IP',init.ip??'203.0.113.7');
  return handleInteractions(new Request(origin+path,{...init,headers}),env,{store,post,now:()=>clock.now});
 };
 const write=(path:string,body:unknown,extra:RequestInit&{cookie?:string;ip?:string}={})=>call(path,{method:extra.method??'PUT',body:typeof body==='string'?body:JSON.stringify(body),...extra,headers:{'Content-Type':'application/json',Origin:origin,...extra.headers}});
 return {store,clock,call,write};
}
const cookieOf=(r:Response,name:string)=>{const v=r.headers.get('Set-Cookie')??'';return v.startsWith(name+'=')?v.split(';')[0]:'';};
const input=(start:number,end:number)=>({anchor:paragraphs[0].anchor,start,end,quote:text.slice(start,end),...markerContext(text,start,end)});

describe('article interactions over HTTP',()=>{
 it('leaves unrelated paths to the rest of the site',async()=>{
  const {call}=setup();
  for(const p of ['/','/knowdes/game','/api/music','/admin/music','/api/article','/api/article/game'])expect(await call(p)).toBeNull();
 });
 it('answers 404 for unknown or unpublished articles and stores nothing',async()=>{
  const {call,write,store}=setup();
  expect((await call('/api/article/draft-post/interactions'))!.status).toBe(404);
  expect((await write('/api/article/draft-post/like',{liked:true}))!.status).toBe(404);
  expect((await store.likeState('draft-post',null)).likes).toBe(0);
 });
 it('reads counts without setting cookies or allowing caching',async()=>{
  const {call}=setup();const r=(await call('/api/article/game/interactions'))!;
  expect(r.status).toBe(200);expect(await r.json()).toEqual({likes:0,liked:false,markers:[],admin:false});
  expect(r.headers.get('Cache-Control')).toBe('no-store');expect(r.headers.get('Set-Cookie')).toBeNull();expect(r.headers.get('X-Content-Type-Options')).toBe('nosniff');
 });
 it('moves a like to the desired state once per browser',async()=>{
  const {write,call}=setup();
  const first=(await write('/api/article/game/like',{liked:true}))!;
  expect(first.status).toBe(200);expect(await first.json()).toEqual({likes:1,liked:true});
  const set=first.headers.get('Set-Cookie')!;
  expect(set).toMatch(/^__Host-kn_reader=[\w-]{43}; Path=\/; Max-Age=31536000; Secure; HttpOnly; SameSite=Lax$/);
  const cookie=cookieOf(first,'__Host-kn_reader');
  for(let i=0;i<3;i++){const again=(await write('/api/article/game/like',{liked:true},{cookie}))!;expect(await again.json()).toEqual({likes:1,liked:true});expect(again.headers.get('Set-Cookie')).toBeNull();}
  expect(await (await call('/api/article/game/interactions',{cookie}))!.json()).toMatchObject({likes:1,liked:true});
  expect(await (await call('/api/article/game/interactions'))!.json()).toMatchObject({likes:1,liked:false});
  const other=(await write('/api/article/game/like',{liked:true}))!;expect(await other.json()).toEqual({likes:2,liked:true});
  expect(await (await write('/api/article/game/like',{liked:false},{cookie}))!.json()).toEqual({likes:1,liked:false});
  expect(await (await write('/api/article/game/like',{liked:false},{cookie}))!.json()).toEqual({likes:1,liked:false});
 });
 it('does not create an identity for a reader who only withdraws',async()=>{
  const {write}=setup();const r=(await write('/api/article/game/like',{liked:false}))!;
  expect(r.status).toBe(200);expect(await r.json()).toEqual({likes:0,liked:false});expect(r.headers.get('Set-Cookie')).toBeNull();
 });
 it('rejects writes from other origins, wrong types, oversized or malformed bodies',async()=>{
  const {write,call,store}=setup();
  expect((await call('/api/article/game/like',{method:'PUT',body:'{"liked":true}',headers:{'Content-Type':'application/json'}}))!.status).toBe(403);
  expect((await write('/api/article/game/like',{liked:true},{headers:{Origin:'https://evil.example'}}))!.status).toBe(403);
  expect((await write('/api/article/game/like',{liked:true},{headers:{'Content-Type':'text/plain'}}))!.status).toBe(415);
  expect((await write('/api/article/game/like','{"liked":'))!.status).toBe(400);
  expect((await write('/api/article/game/like',{liked:'yes'}))!.status).toBe(400);
  expect((await write('/api/article/game/like',JSON.stringify({liked:true,pad:'x'.repeat(5000)})))!.status).toBe(413);
  expect((await call('/api/article/game/like',{method:'POST'}))!.status).toBe(405);
  expect((await store.likeState('game',null)).likes).toBe(0);
 });
 it('limits anonymous writes per address without storing the address',async()=>{
  const {write,store,clock}=setup();const seen:string[]=[];const hit=store.hit.bind(store);store.hit=(b,...rest)=>{seen.push(b);return hit(b,...rest);};
  for(let i=0;i<20;i++)expect((await write('/api/article/game/like',{liked:true}))!.status).toBe(200);
  expect((await write('/api/article/game/like',{liked:true}))!.status).toBe(429);
  expect((await write('/api/article/game/like',{liked:true},{ip:'198.51.100.9'}))!.status).toBe(200);
  expect(seen.every(b=>/^[\w-]{43}$/.test(b)&&!b.includes('203.0.113.7'))).toBe(true);
  clock.now+=61_000;expect((await write('/api/article/game/like',{liked:true}))!.status).toBe(200);
 });
 it('accepts markers only from a valid session and only when they match the current text',async()=>{
  const {call,write,store,clock}=setup();
  const session='__Host-kn_editor='+await issueSession(key,subject,clock.now);
  const m=input(5,9);
  expect((await write('/api/article/game/markers',m,{method:'POST'}))!.status).toBe(403);
  expect((await write('/api/article/game/markers',m,{method:'POST',cookie:'__Host-kn_editor='+await issueSession(key,'someone-else',clock.now)}))!.status).toBe(403);
  expect((await write('/api/article/game/markers',m,{method:'POST',cookie:'__Host-kn_editor='+await issueSession('x'.repeat(43),subject,clock.now)}))!.status).toBe(403);
  expect((await write('/api/article/game/markers',m,{method:'POST',cookie:'__Host-kn_editor='+await issueSession(key,subject,clock.now-13*3600_000)}))!.status).toBe(403);
  const made=(await write('/api/article/game/markers',m,{method:'POST',cookie:session}))!;expect(made.status).toBe(201);
  const {marker}=await made.json() as {marker:{id:string;quote:string}};expect(marker.quote).toBe(text.slice(5,9));
  expect(((await (await write('/api/article/game/markers',m,{method:'POST',cookie:session}))!.json()) as {marker:{id:string}}).marker.id).toBe(marker.id);
  for(const wrong of [{...m,start:6},{...m,quote:'ちがう文'},{...m,prefix:'x'},{...m,suffix:'x'},{...m,anchor:'p-0000000000000000'},{...m,end:999}])
   expect((await write('/api/article/game/markers',wrong,{method:'POST',cookie:session}))!.status).toBe(422);
  for(const invalid of [{...m,anchor:'<script>'},{...m,start:-1},{...m,start:9,end:5},{...m,quote:'q'.repeat(1001)},{...m,extra:1},{anchor:m.anchor}])
   expect((await write('/api/article/game/markers',invalid,{method:'POST',cookie:session}))!.status).toBe(400);
  expect((await store.markers('game')).length).toBe(1);
  const read=await (await call('/api/article/game/interactions',{cookie:session}))!.json() as {admin:boolean;markers:{id:string}[]};
  expect(read.admin).toBe(true);expect(read.markers.map(x=>x.id)).toEqual([marker.id]);
  expect((await call('/api/article/game/markers/'+marker.id,{method:'DELETE',headers:{Origin:origin}}))!.status).toBe(403);
  expect((await call('/api/article/game/markers/'+marker.id,{method:'DELETE',cookie:session}))!.status).toBe(403);
  expect((await call('/api/article/game/markers/'+marker.id,{method:'DELETE',cookie:session,headers:{Origin:origin}}))!.status).toBe(204);
  expect((await store.markers('game')).length).toBe(0);
 });
 it('hides markers that no longer match the text and tells only the editor how many',async()=>{
  const {call,store,clock}=setup();
  await store.addMarker({id:'old',slug:'game',anchor:'p-aaaaaaaaaaaaaaaa',start:0,end:3,quote:'古い文',prefix:'',suffix:'',sourceHash:'hash-0',createdAt:1});
  await store.addMarker({id:'ok',slug:'game',...input(0,3),sourceHash:'hash-1',createdAt:2});
  const reader=await (await call('/api/article/game/interactions'))!.json() as Record<string,unknown>;
  expect((reader.markers as {id:string}[]).map(m=>m.id)).toEqual(['ok']);expect(reader).not.toHaveProperty('unplaced');
  const editor=await (await call('/api/article/game/interactions',{cookie:'__Host-kn_editor='+await issueSession(key,subject,clock.now)}))!.json() as Record<string,unknown>;
  expect(editor.unplaced).toBe(1);
 });
 it('answers unavailable, not a server error page, when storage fails',async()=>{
  const {call,write,store}=setup();
  store.likeState=async()=>{throw new Error('db down');};store.setLike=async()=>{throw new Error('db down');};
  const read=(await call('/api/article/game/interactions'))!;expect(read.status).toBe(503);expect(await read.json()).toEqual({error:'unavailable'});
  expect((await write('/api/article/game/like',{liked:true}))!.status).toBe(503);
 });
 it('refuses a short rate salt as missing configuration',async()=>{
  const {store}=setup();
  expect((await handleInteractions(new Request(origin+'/api/article/game/interactions'),{...env,INTERACTIONS_RATE_SALT:'short'},{store,post}))!.status).toBe(503);
 });
 it('accepts a full-length Japanese quote within the request limit',async()=>{
  const long='あ'.repeat(1200),p=[{anchor:'p-1111111111111111',text:long}];
  const {write,clock}=setup();const session='__Host-kn_editor='+await issueSession(key,subject,clock.now);
  const made=await handleInteractions(new Request(origin+'/api/article/game/markers',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,Cookie:session,'CF-Connecting-IP':'203.0.113.7'},body:JSON.stringify({anchor:p[0].anchor,start:40,end:1040,quote:long.slice(40,1040),...markerContext(long,40,1040)})}),env,{store:memoryStore(),post:()=>({slug:'game',sourceHash:'h',paragraphs:p}),now:()=>clock.now});
  expect(made!.status).toBe(201);void write;
 });
 it('caps markers per article and reports missing configuration as unavailable',async()=>{
  const {write,store,clock}=setup();const session='__Host-kn_editor='+await issueSession(key,subject,clock.now);
  for(let i=0;i<200;i++)await store.addMarker({id:'m'+i,slug:'game',anchor:'p-aaaaaaaaaaaaaaaa',start:i,end:i+1,quote:'x',prefix:'',suffix:'',sourceHash:'h',createdAt:i});
  expect((await write('/api/article/game/markers',input(5,9),{method:'POST',cookie:session}))!.status).toBe(409);
  const r=await handleInteractions(new Request(origin+'/api/article/game/interactions'),{...env,INTERACTIONS_SESSION_KEY:undefined},{store,post});
  expect(r!.status).toBe(503);
 });
});
describe('editor session tokens and marker checks',()=>{
 it('verifies subject, signature and a twelve-hour lifetime',async()=>{
  const token=await issueSession(key,subject,1000);
  expect(await readSession(key,token,subject,1000+12*3600_000-1)).toBe(true);
  expect(await readSession(key,token,subject,1000+12*3600_000)).toBe(false);
  expect(await readSession(key,token,'other',2000)).toBe(false);
  expect(await readSession('z'.repeat(43),token,subject,2000)).toBe(false);
  for(const bad of [null,'','v1.9999999999999.AAAA',token.replace(/^v1\.\d+/,'v1.9999999999999'),token+'x','a.b'])expect(await readSession(key,bad,subject,2000)).toBe(false);
 });
 it('requires the exact quote and its surrounding context at the stored offsets',()=>{
  const ok={anchor:paragraphs[0].anchor,start:5,end:9,quote:text.slice(5,9),...markerContext(text,5,9)};
  expect(markerContext(text,5,9)).toEqual({prefix:text.slice(0,5),suffix:text.slice(9,41)});
  expect(checkMarker(ok,paragraphs)).toBe(true);
  expect(checkMarker({...ok,start:4,end:8},paragraphs)).toBe(false);
  expect(checkMarker({...ok,anchor:paragraphs[1].anchor},paragraphs)).toBe(false);
  expect(checkMarker({...ok,suffix:''},paragraphs)).toBe(false);
 });
});
describe('paragraph text for markers',()=>{
 it('is the text the browser renders, so a line break inside a paragraph or quote is one character',()=>{
  const body='一行目です。\n二行目です。\n\n> 引用の一行目\n> 引用の二行目\n\n画像![代替](/x.png)と`code`と**太字**と==印==。\n';
  const p=renderedParagraphs(body);
  expect(p.map(x=>x.text)).toEqual(['一行目です。\n二行目です。','引用の一行目\n引用の二行目','画像とcodeと太字と印。']);
  expect(p.every(x=>/^p-[0-9a-f]{16}$/.test(x.anchor))).toBe(true);
  const text=p[1].text,start=4,end=10;
  expect(checkMarker({anchor:p[1].anchor,start,end,quote:text.slice(start,end),...markerContext(text,start,end)},p)).toBe(true);
  expect(text.slice(start,end)).toContain('\n');
 });
});

describe('admin login with GitHub',()=>{
 type Github={token?:unknown;tokenStatus?:number;user?:unknown;userStatus?:number;fail?:boolean};
 function world(github:Github={},now=1_000_000){
  const store=memoryStore(),clock={now},calls:{url:string;init?:RequestInit}[]=[];
  const fetcher=(async(input:RequestInfo|URL,init?:RequestInit)=>{
   const url=String(input);calls.push({url,init});
   if(github.fail)throw new Error('network');
   if(url==='https://github.com/login/oauth/access_token')return Response.json(github.token??{access_token:'gho_test',token_type:'bearer',scope:''},{status:github.tokenStatus??200});
   if(url==='https://api.github.com/user')return Response.json(github.user??{id:adminId,type:'User',login:'someone'},{status:github.userStatus??200});
   return new Response(null,{status:204});
  }) as typeof fetch;
  const call=(path:string,init:RequestInit&{cookie?:string;ip?:string}={},e:InteractionsEnv=env)=>{
   const headers=new Headers(init.headers);if(init.cookie)headers.set('Cookie',init.cookie);headers.set('CF-Connecting-IP',init.ip??'203.0.113.7');
   return handleInteractions(new Request(origin+path,{...init,headers}),e,{store,post,now:()=>clock.now,fetch:fetcher});
  };
  const begin=async(next='/knowdes/game')=>{
   const r=(await call('/auth/admin/login?next='+encodeURIComponent(next)))!,to=new URL(r.headers.get('Location')!);
   const pending=r.headers.getSetCookie().find(c=>c.startsWith('__Host-kn_oauth='))!;
   return {r,to,pending,cookie:pending.split(';')[0],state:to.searchParams.get('state')!};
  };
  return {store,clock,calls,call,begin};
 }
 const editorCookie=(r:Response)=>r.headers.getSetCookie().find(c=>c.startsWith('__Host-kn_editor=')&&!c.startsWith('__Host-kn_editor=;'));
 it('sends the browser to GitHub with a state and a PKCE challenge kept in a short-lived cookie',async()=>{
  const {begin}=world(),{r,to,pending,cookie}=await begin();
  expect(r.status).toBe(302);expect(to.origin+to.pathname).toBe('https://github.com/login/oauth/authorize');expect(r.headers.get('Referrer-Policy')).toBe('no-referrer');
  expect(to.searchParams.get('client_id')).toBe('client-id');expect(to.searchParams.get('redirect_uri')).toBe(origin+'/auth/admin/callback');
  expect(to.searchParams.get('code_challenge_method')).toBe('S256');expect(to.searchParams.get('scope')).toBe('');expect(to.searchParams.get('allow_signup')).toBe('false');
  expect(to.searchParams.get('state')).toMatch(/^[\w-]{43}$/);expect(to.toString()).not.toContain('client-secret');
  expect(pending).toMatch(/; Path=\/; Max-Age=600; Secure; HttpOnly; SameSite=Lax$/);expect(editorCookie(r)).toBeUndefined();
  const [,,verifier]=cookie.split('=')[1].split('.');
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));
  expect(to.searchParams.get('code_challenge')).toBe(btoa(String.fromCharCode(...digest)).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_'));
  expect(verifier.length).toBeGreaterThanOrEqual(43);
 });
 it('opens an editor session only when GitHub says the caller is the fixed account',async()=>{
  const {begin,call,calls,clock}=world(),{cookie,state,pending}=await begin();
  const done=(await call(`/auth/admin/callback?code=abc&state=${state}`,{cookie}))!;
  expect(done.status).toBe(303);expect(done.headers.get('Location')).toBe('/knowdes/game');
  const session=editorCookie(done)!;expect(session).toMatch(/; Path=\/; Max-Age=43200; Secure; HttpOnly; SameSite=Strict$/);
  expect(done.headers.getSetCookie()).toContain('__Host-kn_oauth=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
  expect(await readSession(key,session.split(';')[0].split('=')[1],subject,clock.now)).toBe(true);
  const exchange=calls.find(c=>c.url.endsWith('/access_token'))!,form=new URLSearchParams(String(exchange.init!.body));
  expect(exchange.init!.method).toBe('POST');expect(form.get('code')).toBe('abc');expect(form.get('client_secret')).toBe('client-secret');
  expect(form.get('redirect_uri')).toBe(origin+'/auth/admin/callback');expect(form.get('code_verifier')).toBe(pending.split(';')[0].split('=')[1].split('.')[2]);
  expect(new Headers(calls.find(c=>c.url==='https://api.github.com/user')!.init!.headers).get('Authorization')).toBe('Bearer gho_test');
  // The token is neither stored nor sent to the browser.
  expect(JSON.stringify([...done.headers])).not.toContain('gho_test');
  expect((await (await call('/api/article/game/interactions',{cookie:session.split(';')[0]}))!.json()).admin).toBe(true);
 });
 it('refuses every other outcome and never issues a session',async()=>{
  const refused=async(github:Github,change:(x:{cookie:string;state:string})=>{path?:string;cookie?:string}=()=>({}),advance=0)=>{
   const w=world(github),b=await w.begin(),c=change(b);w.clock.now+=advance;
   const r=(await w.call(c.path??`/auth/admin/callback?code=abc&state=${b.state}`,{cookie:'cookie' in c?c.cookie:b.cookie}))!;
   expect(editorCookie(r)).toBeUndefined();expect(r.headers.get('Location')).toBeNull();return r.status;
  };
  expect(await refused({user:{id:adminId+1,type:'User'}})).toBe(403);
  expect(await refused({user:{id:String(adminId),type:'User'}})).toBe(403);
  expect(await refused({user:{id:adminId,type:'Organization'}})).toBe(403);
  expect(await refused({user:{login:'70ki8suda'}})).toBe(403);
  expect(await refused({userStatus:401})).toBe(403);
  expect(await refused({token:{error:'bad_verification_code'}})).toBe(403);
  expect(await refused({token:{access_token:'t',token_type:'mac'}})).toBe(403);
  expect(await refused({tokenStatus:500})).toBe(403);
  expect(await refused({fail:true})).toBe(403);
  expect(await refused({},()=>({cookie:undefined}))).toBe(403);
  expect(await refused({},b=>({path:`/auth/admin/callback?code=abc&state=${b.state.slice(0,-1)}x`}))).toBe(403);
  expect(await refused({},()=>({path:'/auth/admin/callback?code=abc'}))).toBe(403);
  expect(await refused({},b=>({path:`/auth/admin/callback?state=${b.state}`}))).toBe(403);
  expect(await refused({},b=>({path:`/auth/admin/callback?error=access_denied&state=${b.state}`}))).toBe(403);
  expect(await refused({},b=>({cookie:b.cookie.replace(/\.[^.]+$/,'.L2V2aWw')}))).toBe(403);
  expect(await refused({},()=>({}),601_000)).toBe(403);
 });
 it('never contacts GitHub when the state does not match',async()=>{
  const w=world(),b=await w.begin();
  await w.call('/auth/admin/callback?code=abc&state=wrong',{cookie:b.cookie});
  expect(w.calls).toHaveLength(0);
 });
 it('returns only to pages of this site',async()=>{
  for(const [next,want] of [['/knowdes/game','/knowdes/game'],['/knowdes','/knowdes'],['/','/'],['https://evil.example/','/knowdes'],['//evil.example','/knowdes'],['/knowdes/../admin/music','/knowdes'],['/admin/music','/knowdes'],['/knowdes/game?x=1','/knowdes']] as const){
   const w=world(),b=await w.begin(next);
   expect([next,(await w.call(`/auth/admin/callback?code=abc&state=${b.state}`,{cookie:b.cookie}))!.headers.get('Location')]).toEqual([next,want]);
  }
 });
 it('returns English visitors to their /en page, and still refuses anything else',async()=>{
  for(const [next,want] of [['/en','/en'],['/en/knowdes','/en/knowdes'],['/en/knowdes/game','/en/knowdes/game'],['/en/','/knowdes'],['/en/admin/music','/knowdes'],['/en/knowdes/game?x=1','/knowdes'],['/en/knowdes/../admin','/knowdes'],['/en//evil.example','/knowdes'],['/english/knowdes','/knowdes'],['/en/en/knowdes','/knowdes'],['https://evil.example/en/knowdes','/knowdes']] as const){
   const w=world(),b=await w.begin(next);
   expect([next,(await w.call(`/auth/admin/callback?code=abc&state=${b.state}`,{cookie:b.cookie}))!.headers.get('Location')]).toEqual([next,want]);
  }
 });
 it('words the refusal in the visitor\'s language',async()=>{
  const text=async(lang?:string)=>{
   const w=world({user:{id:adminId+1,type:'User'}}),b=await w.begin('/en/knowdes/game');
   const r=(await w.call(`/auth/admin/callback?code=abc&state=${b.state}`,{cookie:b.cookie+(lang?`; lang=${lang}`:'')}))!;
   return [r.status,await r.text()] as const;
  };
  expect(await text('en')).toEqual([403,'Could not sign in as administrator.']);
  expect(await text('ja')).toEqual([403,'管理者としてログインできませんでした。']);
  expect(await text()).toEqual([403,'管理者としてログインできませんでした。']);
 });
 it('logs out only its holder and only from the site itself',async()=>{
  const {call,clock}=world();const session='__Host-kn_editor='+await issueSession(key,subject,clock.now);
  expect((await call('/auth/admin/logout',{cookie:session}))!.status).toBe(405);
  expect((await call('/auth/admin/logout',{method:'POST',cookie:session}))!.status).toBe(403);
  expect((await call('/auth/admin/logout',{method:'POST',headers:{Origin:origin}}))!.status).toBe(403);
  const ended=(await call('/auth/admin/logout',{method:'POST',cookie:session,headers:{Origin:origin}}))!;
  expect(ended.status).toBe(204);expect(ended.headers.get('Set-Cookie')).toBe('__Host-kn_editor=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Strict');
 });
 it('is unavailable without its configuration, while reading and liking keep working',async()=>{
  for(const missing of ['GITHUB_OAUTH_CLIENT_ID','GITHUB_OAUTH_CLIENT_SECRET','ADMIN_GITHUB_ID'] as const){
   const w=world(),partial={...env,[missing]:undefined};
   expect((await w.call('/auth/admin/login',{},partial))!.status).toBe(503);
   expect((await w.call('/auth/admin/callback?code=a&state=b',{},partial))!.status).toBe(503);
   expect((await w.call('/api/article/game/interactions',{},partial))!.status).toBe(200);
  }
  const w=world();
  expect((await w.call('/auth/admin/login',{},{...env,ADMIN_GITHUB_ID:'not-a-number'}))!.status).toBe(503);
  expect((await w.call('/auth/admin/login',{},{...env,ADMIN_GITHUB_ID:'9999999999999999'}))!.status).toBe(503);
  const liked=(await w.call('/api/article/game/like',{method:'PUT',headers:{'Content-Type':'application/json',Origin:origin},body:'{"liked":true}'},{...env,GITHUB_OAUTH_CLIENT_ID:undefined}))!;expect(liked.status).toBe(200);
  // A session signed for the old Access subject, or for another account, is not an editor.
  for(const other of ['owner-sub','github:1'])expect((await (await w.call('/api/article/game/interactions',{cookie:'__Host-kn_editor='+await issueSession(key,other,w.clock.now)}))!.json()).admin).toBe(false);
  expect(await w.call('/admin/music/editor-session')).toBeNull();
 });
 it('limits login attempts per address',async()=>{
  const w=world();
  for(let i=0;i<10;i++)expect((await w.call('/auth/admin/login'))!.status).toBe(302);
  expect((await w.call('/auth/admin/login'))!.status).toBe(429);
  expect((await w.call('/auth/admin/login',{ip:'203.0.113.8'}))!.status).toBe(302);
 });
});
