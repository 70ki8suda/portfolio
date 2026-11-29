import type {Plugin} from 'vite';
import {emptyLibrary,mergeLibrary,projectLibrary,projectPlays,readView} from '../src/music/model';
/** Synthetic only. Installed only for explicit local Vite development, never production. */
export function musicPreviewServer(enabled:boolean):Plugin {
 return {name:'local-synthetic-music',configureServer(server){if(!enabled)return;server.middlewares.use((req,res,next)=>{
  if(req.url?.split('?')[0]!=='/api/music'||!/^127\.0\.0\.1:\d+$/.test(req.headers.host??''))return next();
  // 60 plays spread over 170 days: enough to exercise accumulation, every granularity and the display bound.
  // Every fifth track has a guest performer, every seventh album is credited to two artists; the rest stand alone.
  const id=(n:number)=>String(n).padStart(22,'0'),now=Date.now(),artist=(n:number)=>({id:id(n),name:'架空の演奏者 '+(n-300),external_urls:{spotify:'https://open.spotify.com/artist/'+id(n)}});
  const items=Array.from({length:60},(_,i)=>({played_at:new Date(now-i*i*4080000-60000).toISOString(),track:{id:id(i+1),type:'track',name:'架空の曲 '+(i+1),explicit:false,artists:[artist(301+i%9),...(i%5===0?[artist(320+i%3)]:[])],external_urls:{spotify:'https://open.spotify.com/track/'+id(i+1)},album:{id:id(101+i%17),name:'架空のアルバム '+(i%17+1),artists:[artist(301+(i%17)%9),...((i%17)%7===3?[artist(330)]:[])],images:[],external_urls:{spotify:'https://open.spotify.com/album/'+id(101+i%17)}}}}));
  const library=emptyLibrary();for(const page of [items.slice(0,50),items.slice(50)])mergeLibrary(library,projectPlays({items:page}).plays,now);
  // Two synthetic artist photos (the second is one that will not load); every other artist has none.
  library.artists['artist:'+id(301)].photo={url:'https://i.scdn.co/image/syntheticwide',at:now};library.artists['artist:'+id(302)].photo={url:'https://i.scdn.co/image/syntheticbroken',at:now};
  res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(projectLibrary(library,now,readView(new URL(req.url!,'http://local').searchParams.get('view')))));
 });}};
}
