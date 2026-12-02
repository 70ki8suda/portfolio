import handler from '@tanstack/react-start/server-entry';
import {handleMusic,type MusicEnv} from './music/http.server';
import {handleInteractions,type InteractionDeps,type InteractionsEnv} from './interactions/http.server';
import {interactionPost} from './interactions/post.server';
import {memoryStore} from './interactions/store.server';
import {localeRedirect} from './i18n/redirect.server';
import {staticPage} from './i18n/staticPages';
export {MusicStore} from './music/MusicStore.server';

// The local dev server has no secrets and no D1: it gets throwaway values and an in-memory store.
// `import.meta.env.DEV` is false in the production build, so none of this can run on the deployed Worker.
const devStore=import.meta.env.DEV?memoryStore():undefined;
function interactions(request:Request,env:InteractionsEnv){
 const deps:InteractionDeps={post:interactionPost};
 if(import.meta.env.DEV){
  env={...env,MUSIC_ORIGIN:new URL(request.url).origin,ADMIN_GITHUB_ID:env.ADMIN_GITHUB_ID??'1',INTERACTIONS_SESSION_KEY:'local-development-session-key-not-secret',INTERACTIONS_RATE_SALT:'local-development-rate-salt'};
  // Always in memory locally: the local D1 that the binding creates has no schema and should not be relied on.
  deps.store=devStore;
  // With the fixture flag the login link signs in at once; without it, login is unavailable locally.
  deps.localAdmin=process.env.INTERACTIONS_FIXTURE_ADMIN==='1';
  if(!deps.localAdmin)env={...env,GITHUB_OAUTH_CLIENT_ID:undefined,GITHUB_OAUTH_CLIENT_SECRET:undefined};
 }
 return handleInteractions(request,env,deps);
}
type CfRequest=Request&{cf?:{country?:string;botManagement?:{verifiedBot?:boolean}}};
type AssetsEnv={ASSETS?:{fetch(request:Request):Promise<Response>}};
export default {
 async fetch(request:CfRequest,env:MusicEnv&InteractionsEnv&AssetsEnv){
  // Language routing runs before anything else, but only ever answers document loads of non-API paths.
  // Tests pin the visitor's country locally; production builds drop this branch (import.meta.env.DEV is false).
  const country=import.meta.env.DEV?request.headers.get('X-Dev-Country')??undefined:request.cf?.country;
  const moved=localeRedirect(request,country,request.cf?.botManagement?.verifiedBot);
  if(moved)return moved;
  // Static pages reach the Worker only because wrangler lists them in run_worker_first; ASSETS.fetch never re-enters it.
  if(env.ASSETS&&staticPage(new URL(request.url).pathname))return env.ASSETS.fetch(request);
  return await interactions(request,env)??await handleMusic(request,env)??handler.fetch(request);
 },
};
