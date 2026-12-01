import handler from '@tanstack/react-start/server-entry';
import {handleMusic,type MusicEnv} from './music/http.server';
import {handleInteractions,type InteractionDeps,type InteractionsEnv} from './interactions/http.server';
import {interactionPost} from './interactions/post.server';
import {memoryStore} from './interactions/store.server';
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
export default {
 async fetch(request:Request,env:MusicEnv&InteractionsEnv){return await interactions(request,env)??await handleMusic(request,env)??handler.fetch(request);},
};
