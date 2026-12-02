import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react';
import * as stylex from '@stylexjs/stylex';
import {useRouterState} from '@tanstack/react-router';
import {selectedAnnotationRanges} from '../blog/annotationDom';
import {annotationsEnabled} from '../blog/commentAnnotations';
import {switchHref} from '../i18n/locale';
import {useLocale,useMessages} from '../i18n/messages';
import {interactionMessages} from './interactions.messages';
import {markerContext,MARKER_QUOTE_MAX,type Marker} from './markers';
import {hideMarkers,markerAtPoint,MARKER_HIGHLIGHT,showMarkers} from './markerDom';
import {xShareUrl} from './shareUrl';

const styles=stylex.create({
 bar:{display:'flex',flexWrap:'wrap',alignItems:'center',gap:12,marginBlock:32,paddingBlock:16,borderTopWidth:1,borderTopStyle:'solid',borderTopColor:'#52685f30'},
 button:{fontFamily:'inherit',fontSize:14,color:'#263d35',backgroundColor:'transparent',borderWidth:1,borderStyle:'solid',borderColor:'#52685f80',borderRadius:999,paddingInline:16,minHeight:44,display:'inline-flex',alignItems:'center',gap:8,cursor:'pointer',textDecoration:'none'},
 pressed:{backgroundColor:'#263d35',color:'#f5f5ed',borderColor:'#263d35'},
 count:{fontVariantNumeric:'tabular-nums',minWidth:'1.5ch',textAlign:'center'},
 note:{fontSize:12,color:'#465a51',margin:0},
 floating:{position:'fixed',zIndex:101,fontFamily:'inherit',fontSize:13,color:'#263d35',backgroundColor:'#f5f5ed',borderWidth:1,borderStyle:'solid',borderColor:'#52685f',borderRadius:8,paddingInline:12,minHeight:44,cursor:'pointer',boxShadow:'0 2px 10px #0003'},
});
type State={status:'loading'|'ready'|'error';likes:number|null;liked:boolean;markers:Marker[];admin:boolean;unplaced:number};
type Floating={kind:'add';x:number;y:number;inputs:Omit<Marker,'id'>[]}|{kind:'remove';x:number;y:number;id:string};
const initial:State={status:'loading',likes:null,liked:false,markers:[],admin:false,unplaced:0};
const highlightsSupported=()=>typeof CSS!=='undefined'&&'highlights' in CSS;
// The comment icon sits above the selection (or below it near the top of the screen). The marker
// button always takes the other side, so the two never cover each other or the selected text.
function place(rect:DOMRect){
 const y=rect.top>=60?rect.bottom+8:rect.bottom+60;
 return {x:Math.max(8,Math.min(rect.left,window.innerWidth-168)),y:Math.max(8,Math.min(y,window.innerHeight-52))};
}

/** Likes, the X share link and shared markers for one article. The page works without it: all of this loads after render. */
export function ArticleInteractions({slug,title,canonical}:{slug:string;title:string;canonical:string}){
 const locale=useLocale(),m=useMessages(interactionMessages),publicHref=useRouterState({select:s=>s.location.publicHref}),enabled=annotationsEnabled(locale);
 // Marker offsets are Japanese-paragraph offsets: English pages neither paint nor create them.
 const failure=(status:number)=>status===422?m.failure422:status===409?m.failure409:status===413||status===400?m.failureTooLong:status===403?m.failure403:m.failureDefault;
 const bar=useRef<HTMLDivElement>(null),desired=useRef<boolean|null>(null),sending=useRef(false);
 const [state,setState]=useState<State>(initial),[floating,setFloating]=useState<Floating|null>(null),[notice,setNotice]=useState('');
 const api=`/api/article/${slug}`,markersRef=useRef<Marker[]>([]);
 markersRef.current=state.markers;
 const article=()=>bar.current?.closest('article')??null;

 const load=useCallback(async(signal?:AbortSignal)=>{
  setState(s=>({...s,status:'loading'}));
  try{
   const response=await fetch(`${api}/interactions`,{signal,credentials:'same-origin'});if(!response.ok)throw new Error('unavailable');
   const data=await response.json() as {likes:number;liked:boolean;markers:Marker[];admin:boolean;unplaced?:number};
   if(!Number.isInteger(data.likes)||data.likes<0||typeof data.liked!=='boolean'||!Array.isArray(data.markers))throw new Error('invalid');
   setState({status:'ready',likes:data.likes,liked:data.liked,markers:data.markers,admin:data.admin===true,unplaced:data.unplaced??0});
  }catch{if(!signal?.aborted)setState(s=>({...s,status:'error',likes:null}));}
 },[api]);
 // Wait for an idle moment: nothing here is needed for first render, and the page's own
 // deep-link scroll and related-claim buttons should settle without competing work.
 useEffect(()=>{
  const controller=new AbortController();
  const start=()=>{if(!controller.signal.aborted)void load(controller.signal);};
  const idle=typeof window.requestIdleCallback==='function'?window.requestIdleCallback(start,{timeout:2500}):window.setTimeout(start,400);
  return()=>{controller.abort();if(typeof window.cancelIdleCallback==='function')window.cancelIdleCallback(idle);else window.clearTimeout(idle);};
 },[load]);

 // Painted as highlights over the rendered paragraphs; the DOM itself is not changed.
 useLayoutEffect(()=>{
  const root=article();if(!root)return;
  if(!enabled)return;
  showMarkers(root,state.markers);
  return()=>{hideMarkers();};
 },[state.markers,enabled]);

 async function send(){
  if(sending.current)return;sending.current=true;
  try{
   while(desired.current!==null){
    const liked=desired.current;desired.current=null;
    const response=await fetch(`${api}/like`,{method:'PUT',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({liked})});
    if(!response.ok)throw new Error(response.status===429?m.rateLimited:m.saveFailed);
    const data=await response.json() as {likes:number;liked:boolean};
    if(desired.current===null)setState(s=>({...s,likes:data.likes,liked:data.liked}));
   }
  }catch(error){desired.current=null;setNotice(error instanceof Error?error.message:m.saveFailed);void load();}
  finally{sending.current=false;}
 }
 function toggle(){
  if(state.status!=='ready'||state.likes===null)return;
  const liked=!state.liked;setNotice('');
  setState(s=>({...s,liked,likes:Math.max(0,(s.likes??0)+(liked?1:-1))}));
  desired.current=liked;void send();
 }

 // Editor only: offer a marker for the current selection, or removal for a clicked marker.
 useEffect(()=>{
  if(!state.admin||!enabled)return;
  const root=article();if(!root)return;
  const onSelection=()=>{
   const selection=window.getSelection();if(!selection||selection.isCollapsed){setFloating(f=>f?.kind==='add'?null:f);return;}
   try{
    const ranges=selectedAnnotationRanges(root,selection).filter(r=>r.end>r.start);if(!ranges.length){setFloating(null);return;}
    const inputs=ranges.map(r=>{const text=root.querySelector<HTMLElement>(`p[id="${r.anchor}"]`)?.textContent??'';return {anchor:r.anchor,start:r.start,end:r.end,quote:text.slice(r.start,r.end),...markerContext(text,r.start,r.end)};});
    setFloating({kind:'add',...place(selection.getRangeAt(0).getBoundingClientRect()),inputs});
   }catch{setFloating(null);}
  };
  const onClick=(event:MouseEvent)=>{
   if((event.target as Element|null)?.closest?.('[data-marker-action]'))return;
   const marker=window.getSelection()?.isCollapsed&&root.contains(event.target as Node)?markerAtPoint(root,markersRef.current,event.clientX,event.clientY):null;
   // Any other click, in the article or outside it, withdraws a pending removal.
   if(!marker){setFloating(f=>f?.kind==='remove'?null:f);return;}
   removalScroll=window.scrollY;
   setFloating({kind:'remove',x:Math.max(8,Math.min(event.clientX-20,window.innerWidth-168)),y:Math.max(8,Math.min(event.clientY+16,window.innerHeight-52)),id:marker.id});
  };
  const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')setFloating(null);};
  // The selection offer follows its text. A removal offer survives the small scroll a click can cause,
  // and closes once the reader has clearly moved on.
  let removalScroll=0; // where the page was when the removal offer opened
  const onScroll=()=>{
   if(!window.getSelection()?.isCollapsed){onSelection();return;}
   setFloating(f=>f?.kind==='remove'&&Math.abs(window.scrollY-removalScroll)>160?null:f);
  };
  document.addEventListener('selectionchange',onSelection);document.addEventListener('click',onClick);document.addEventListener('keydown',onKey);window.addEventListener('scroll',onScroll,{passive:true});
  return()=>{document.removeEventListener('selectionchange',onSelection);document.removeEventListener('click',onClick);document.removeEventListener('keydown',onKey);window.removeEventListener('scroll',onScroll);};
 },[state.admin,enabled]);

 async function act(){
  const current=floating;if(!current)return;setFloating(null);setNotice('');
  try{
   if(current.kind==='remove'){
    const response=await fetch(`${api}/markers/${current.id}`,{method:'DELETE',credentials:'same-origin'});if(!response.ok)throw new Error(failure(response.status));
    setState(s=>({...s,markers:s.markers.filter(m=>m.id!==current.id)}));return;
   }
   if(current.inputs.some(i=>i.quote.length>MARKER_QUOTE_MAX))throw new Error(m.quoteTooLong(MARKER_QUOTE_MAX));
   const added:Marker[]=[];
   try{
    for(const input of current.inputs){
     const response=await fetch(`${api}/markers`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});
     if(!response.ok)throw new Error(failure(response.status)+(added.length?m.partlySaved(current.inputs.length,added.length):''));
     added.push(((await response.json()) as {marker:Marker}).marker);
    }
    window.getSelection()?.removeAllRanges();
   }finally{if(added.length)setState(s=>({...s,markers:[...s.markers.filter(m=>!added.some(a=>a.id===m.id)),...added]}));}
  }catch(error){setNotice(error instanceof Error&&error.message?error.message:failure(0));if(!(error instanceof Error&&error.message))void load();}
 }

 async function endSession(){
  setFloating(null);
  try{const response=await fetch('/auth/admin/logout',{method:'POST',credentials:'same-origin'});if(!response.ok)throw new Error();setState(s=>({...s,admin:false,unplaced:0}));}
  catch{setNotice(m.endSessionFailed);}
 }
 const count=state.likes===null?'—':String(state.likes);
 return <div ref={bar} lang={locale} data-article-interactions {...stylex.props(styles.bar)}>
  <style>{`::highlight(${MARKER_HIGHLIGHT}){background-color:rgba(236,200,92,.42);color:inherit;}`}</style>
  <button type="button" onClick={toggle} disabled={state.status!=='ready'} aria-pressed={state.liked} aria-label={state.likes===null?m.likeLoading:m.likeLabel(state.likes)} {...stylex.props(styles.button,state.liked&&styles.pressed)}>
   <span aria-hidden="true">{state.liked?'♥':'♡'}</span><span>{m.like}</span><span data-like-count {...stylex.props(styles.count)}>{count}</span>
  </button>
  <a href={xShareUrl(title,canonical)} target="_blank" rel="noopener noreferrer" {...stylex.props(styles.button)}>{m.share}</a>
  {state.status==='error'&&<button type="button" onClick={()=>void load()} {...stylex.props(styles.button)}>{m.reload}</button>}
  {state.admin&&<p data-editor-mode {...stylex.props(styles.note)}>{enabled?m.editorMode:<>{m.enEditorNote} <a href={switchHref(publicHref,'ja')}>{m.enEditorLink}</a> </>}{enabled&&!highlightsSupported()&&m.noHighlights}{enabled&&state.unplaced>0&&m.unplaced(state.unplaced)} <button type="button" data-editor-end onClick={()=>void endSession()} {...stylex.props(styles.button)}>{m.endEditing}</button></p>}
  {notice&&<p role="status" {...stylex.props(styles.note)}>{notice}</p>}
  {enabled&&state.admin&&floating&&<button type="button" data-marker-action={floating.kind} style={{left:floating.x,top:floating.y}} onMouseDown={e=>e.preventDefault()} onClick={()=>void act()} {...stylex.props(styles.floating)}>{floating.kind==='add'?m.addMarker:m.removeMarker}</button>}
 </div>;
}
