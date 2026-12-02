import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import * as stylex from '@stylexjs/stylex';
import {useRouter,useRouterState} from '@tanstack/react-router';
import {switchHref} from '../i18n/locale';
import {useLocale,useMessages} from '../i18n/messages';
import {commentMessages,type CommentMessages} from './comments.messages';
import {clearCommentSession,getCommentSession,commentTarget,rangeCommentTarget,discussionUrl,GISCUS_ORIGIN,widgetUrl,type CommentTarget} from './githubComments';
import {annotationHash,annotationsEnabled,CommentError,createAnnotation,decodeAnnotation,validateAnnotation,type CommentAnnotation} from './commentAnnotations';
import {annotationParagraphs,selectedAnnotationRanges,annotationRange} from './annotationDom';
import {useCommentIndex} from './useCommentIndex';
import type {IndexedComment,CommentIndexState} from './commentIndex';
const styles=stylex.create({
 area:{marginBlock:20,padding:16,borderWidth:1,borderStyle:'solid',borderColor:'#52685f50',borderRadius:12,color:'#263d35',backgroundColor:'#f5f5ed'},
 actions:{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'},
 button:{fontFamily:'inherit',fontSize:13,color:'#263d35',backgroundColor:'#f5f5ed',borderWidth:1,borderStyle:'solid',borderColor:'#52685f80',borderRadius:6,padding:'8px 10px',cursor:'pointer',minHeight:44},
 link:{fontSize:13,color:'#34584a',overflowWrap:'anywhere'},
 note:{fontSize:12,lineHeight:1.7,color:'#465a51',marginBlock:10},
 frame:{width:'100%',borderWidth:0,minHeight:250,colorScheme:'light'},
 popup:{position:'fixed',right:8,bottom:8,width:'min(420px, calc(100vw - 16px))',boxSizing:'border-box',maxHeight:'70dvh',overflowY:'auto',zIndex:100,padding:10,borderWidth:1,borderStyle:'solid',borderColor:'#52685f',borderRadius:12,backgroundColor:'#f5f5ed',color:'#263d35',boxShadow:'0 6px 28px #0003'},
 quote:{fontSize:13,lineHeight:1.5,overflowWrap:'anywhere',whiteSpace:'pre-wrap',margin:'6px 0',maxHeight:90,overflowY:'auto'},
 head:{display:'flex',alignItems:'center',justifyContent:'space-between',gap:8,position:'sticky',top:-10,backgroundColor:'#f5f5ed',zIndex:1},
 selectionIcon:{position:'fixed',zIndex:99,width:44,height:44,padding:10,display:'flex',alignItems:'center',justifyContent:'center',borderWidth:1,borderStyle:'solid',borderColor:'#52685f80',borderRadius:8,color:'#263d35',backgroundColor:'#f5f5ed',boxShadow:'0 2px 10px #0002',cursor:'pointer'},
 close:{fontFamily:'inherit',fontSize:24,lineHeight:1,width:44,height:44,flexShrink:0,borderWidth:0,backgroundColor:'transparent',color:'#263d35',cursor:'pointer'},
 widget:{margin:0,padding:0,minWidth:0},
 metadata:{fontSize:12,lineHeight:1.5,color:'#465a51',marginBlock:6},
});
type Post={slug:string;title:string;body:string};
type ContextValue={ready:boolean;post:Post;notice:string;index:CommentIndexState;entries:IndexedComment[];openArticle:(origin?:HTMLElement)=>void;openExisting:(entry:IndexedComment,origin?:HTMLElement)=>void;manual:(anchor:string,start:number,end:number)=>void;paragraphs:{anchor:string;text:string}[]};
const Context=createContext<ContextValue|null>(null);
// Coded failures (and only those) are shown in the page language; anything else keeps its own text.
const errorText=(m:CommentMessages,error:unknown,fallback:string)=>error instanceof CommentError?m.errors[error.code]:error instanceof Error?error.message:fallback;
export function CommentProvider({post,children}:{post:Post;children:ReactNode}){
 const router=useRouter(),locale=useLocale(),m=useMessages(commentMessages),enabled=annotationsEnabled(locale);
 // Persist the comment target without re-running the article's existing hash scroll.
 const replaceCommentUrl=(url:URL)=>{void router.navigate({href:url.pathname+url.search+url.hash,replace:true,state:true,resetScroll:false,hashScrollIntoView:false});};
 const root=useRef<HTMLDivElement>(null),heading=useRef<HTMLHeadingElement>(null),generation=useRef(0),selectionGeneration=useRef(0),focusOnOpen=useRef(false),returnAnchor=useRef(''),returnElement=useRef<HTMLElement|null>(null),targetRef=useRef<CommentTarget|null>(null),restoreRequest=useRef<{number:string;turn:number}|null>(null);
 const selectionButton=useRef<HTMLButtonElement>(null),iconPointer=useRef(false);
 const [pending,setPending]=useState<{annotation:CommentAnnotation;x:number;y:number}|null>(null);
 const [revision,setRevision]=useState(''),[notice,setNotice]=useState(''),[target,setTarget]=useState<CommentTarget|null>(null),[quote,setQuote]=useState('');
 const [paragraphs,setParagraphs]=useState<{anchor:string;text:string}[]>([]),[placed,setPlaced]=useState<IndexedComment[]>([]),[choices,setChoices]=useState<IndexedComment[]>([]);
 const index=useCommentIndex(),entries=index.entries.filter(e=>e.annotation.slug===post.slug);
 const ready=!!revision;
 function begin(){selectionGeneration.current++;setPending(null);iconPointer.current=false;restoreRequest.current=null;return ++generation.current;}
 function close(){begin();targetRef.current=null;setTarget(null);setChoices([]);setNotice('');const u=new URL(location.href);u.searchParams.delete('annotation');u.searchParams.delete('discussion');u.searchParams.delete('comment');replaceCommentUrl(u);
  const anchor=returnAnchor.current?root.current?.querySelector<HTMLElement>(`p[id="${returnAnchor.current}"]`):null;
  const destination=anchor??(returnElement.current?.isConnected?returnElement.current:null)??root.current?.querySelector<HTMLElement>('[data-article-comment-button]');destination?.focus({preventScroll:true});
 }
 function open(next:CommentTarget,text:string,explicit=true,origin:HTMLElement|null=null,anchor=''){
  try{widgetUrl(next,getCommentSession(),next.backLink,locale);}catch{setNotice(m.errors.too_long);return;}
  const current=targetRef.current;
  if(current&&current.key!==next.key&&!window.confirm(m.confirmSwitch))return;
  returnElement.current=origin;returnAnchor.current=anchor;targetRef.current=next;
  focusOnOpen.current=explicit;setTarget(next);setQuote(text);setChoices([]);
  const nextUrl=new URL(next.backLink),url=new URL(location.href);for(const name of ['annotation','discussion','comment']){url.searchParams.delete(name);const value=nextUrl.searchParams.get(name);if(value)url.searchParams.set(name,value);}replaceCommentUrl(url);
 }
 async function openRange(a:CommentAnnotation,explicit=true,turn=begin(),stillSelected=()=>true){
  try{
   if(!root.current||!await validateAnnotation(a,post.slug,revision||await annotationHash(post.body),annotationParagraphs(root.current)))throw new CommentError('restore');
   const next=await rangeCommentTarget(post,a);if(turn===generation.current&&stillSelected())open(next,a.quote,explicit,null,a.segments[0].anchor);
  }catch(error){if(turn===generation.current)setNotice(errorText(m,error,m.quoteUnverifiable));}
 }
 async function openExisting(entry:IndexedComment,explicit=true,turn=begin(),origin:HTMLElement|null=null){
  try{
   const url=new URL('/api/discussions',GISCUS_ORIGIN);url.searchParams.set('repo','70ki8suda/portfolio');url.searchParams.set('number',String(entry.number));
   const response=await fetch(url,{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new CommentError('conversation_unavailable');
   const data=await response.json() as {id?:string;url?:string};if(data.id!==entry.id||data.url!==entry.url)throw new CommentError('conversation_mismatch');
   const link=new URL(`/knowdes/${post.slug}`,location.origin);link.searchParams.set('discussion',String(entry.number));
   const next:CommentTarget={term:entry.term,revision:entry.annotation.bodyRevision,backLink:link.toString(),description:'',searchUrl:entry.url,key:`discussion:${entry.id}`,number:entry.number};
   if(turn===generation.current)open(next,entry.annotation.quote,explicit,origin);
  }catch(error){if(turn===generation.current)setNotice(errorText(m,error,m.conversationUnknown));}
 }
 useEffect(()=>{
  setPending(null);iconPointer.current=false;let alive=true;const turn=++generation.current;const url=new URL(location.href);restoreRequest.current=url.searchParams.has('discussion')?{number:url.searchParams.get('discussion')!,turn}:null;
  setParagraphs(annotationParagraphs(root.current!));void annotationHash(post.body).then(async hash=>{
   if(!alive)return;setRevision(hash);if(turn!==generation.current)return;const encoded=url.searchParams.get('annotation');
   if(encoded&&enabled){const a=await decodeAnnotation(encoded,post.slug,hash,annotationParagraphs(root.current!));if(!alive||turn!==generation.current)return;if(a)await openRange(a,false,turn);else setNotice(m.restoreChanged);}
   else if(url.searchParams.get('comment')==='article'){const t=await commentTarget(post);if(alive&&turn===generation.current)open(t,'',false);}
  });
  return()=>{alive=false;generation.current++;selectionGeneration.current++;restoreRequest.current=null;};
 },[post.slug,post.body]);
 useEffect(()=>{if(target&&focusOnOpen.current){heading.current?.focus({preventScroll:true});focusOnOpen.current=false;}},[target]);
 useEffect(()=>{
  if(!ready||!enabled)return;let timer:ReturnType<typeof setTimeout>,pointerDown=false,keyboardSelecting=false;
  const dismiss=()=>{clearTimeout(timer);selectionGeneration.current++;iconPointer.current=false;setPending(null);};
  const selected=()=>{
   if(iconPointer.current||document.activeElement===selectionButton.current)return;
   clearTimeout(timer);setPending(null);const turn=++selectionGeneration.current;if(pointerDown||keyboardSelecting)return;
   timer=setTimeout(async()=>{
    const selection=getSelection();if(!selection||selection.isCollapsed||!root.current)return;
    try{
     const ranges=selectedAnnotationRanges(root.current,selection);if(!ranges.length||turn!==selectionGeneration.current)return;
     const rect=selection.getRangeAt(0).getBoundingClientRect();
     if(rect.bottom<=0||rect.top>=innerHeight)return;
     const x=Math.max(8,Math.min(innerWidth-52,rect.left+rect.width/2-22));
     const y=Math.max(8,Math.min(innerHeight-52,rect.top>=60?rect.top-52:rect.bottom+8));
     const annotation=await createAnnotation(post.slug,revision,annotationParagraphs(root.current),ranges);
     if(turn===selectionGeneration.current&&!pointerDown&&!keyboardSelecting)setPending({annotation,x,y});
    }catch{/* Non-paragraph selections remain native selections, without a popup. */}
   },300);
  };
  const down=(event:PointerEvent)=>{
   if(event.target instanceof Node&&selectionButton.current?.contains(event.target)){iconPointer.current=true;return;}
   dismiss();if(event.target instanceof Node&&root.current?.contains(event.target))pointerDown=true;
  };
  const up=(event:PointerEvent)=>{
   if(iconPointer.current){const button=selectionButton.current,rect=button?.getBoundingClientRect();if(!button||!(event.target instanceof Node)||!button.contains(event.target)||(event.isTrusted&&rect&&(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)))dismiss();return;}
   if(pointerDown){pointerDown=false;selected();}
  };
  const cancel=()=>{pointerDown=false;dismiss();};
  const keydown=(event:KeyboardEvent)=>{if(event.key==='Escape'){dismiss();return;}if(event.shiftKey&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(event.key)){keyboardSelecting=true;dismiss();}};
  const keyup=()=>{if(keyboardSelecting){keyboardSelecting=false;selected();}};
  document.addEventListener('selectionchange',selected);document.addEventListener('pointerdown',down,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',cancel,true);document.addEventListener('keydown',keydown,true);document.addEventListener('keyup',keyup,true);
  window.addEventListener('scroll',dismiss,true);window.addEventListener('resize',dismiss);
  return()=>{clearTimeout(timer);selectionGeneration.current++;document.removeEventListener('selectionchange',selected);document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',cancel,true);document.removeEventListener('keydown',keydown,true);document.removeEventListener('keyup',keyup,true);window.removeEventListener('scroll',dismiss,true);window.removeEventListener('resize',dismiss);};
 },[ready,enabled,revision,post.slug]);
 useEffect(()=>{
  let alive=true;const registry=(CSS as unknown as {highlights?:Map<string,unknown>}).highlights;
  void (async()=>{const valid:IndexedComment[]=[];if(enabled&&root.current)for(const e of entries)if(e.comments+e.replies>0&&await validateAnnotation(e.annotation,post.slug,revision,annotationParagraphs(root.current)))valid.push(e);
   if(!alive)return;setPlaced(valid);registry?.delete('blog-comments');
   const HighlightClass=(window as unknown as {Highlight?:new(...ranges:Range[])=>unknown}).Highlight;
   if(root.current&&registry&&HighlightClass){const ranges=valid.flatMap(e=>e.annotation.segments.map(s=>annotationRange(root.current!,s)).filter((r):r is Range=>!!r));registry.set('blog-comments',new HighlightClass(...ranges));}
  })();
  return()=>{alive=false;registry?.delete('blog-comments');};
 },[index,enabled,revision,post.slug]);
 useEffect(()=>{
  const request=restoreRequest.current;if(!request||!ready||index.state!=='fresh'||request.turn!==generation.current)return;
  restoreRequest.current=null;const entry=entries.find(e=>String(e.number)===request.number);
  if(entry)void openExisting(entry,false,request.turn);else setNotice(m.conversationMissing);
 },[index,ready,post.slug]);
 useEffect(()=>{if(!target&&!choices.length&&!notice)return;const escape=(event:KeyboardEvent)=>{if(event.key==='Escape')close();};document.addEventListener('keydown',escape);return()=>document.removeEventListener('keydown',escape);},[target,choices.length,notice]);
 const manual=(anchor:string,start:number,end:number)=>{const turn=begin();if(!enabled)return;if(start===end){setNotice(m.selectText);return;}if(root.current)void createAnnotation(post.slug,revision,annotationParagraphs(root.current),[{anchor,start,end}]).then(a=>{if(turn!==generation.current)return;setNotice('');return openRange(a,true,turn);}).catch(error=>{if(turn===generation.current)setNotice(errorText(m,error,m.quoteUnverifiable));});};
 const openArticle=(origin?:HTMLElement)=>{const turn=begin();void commentTarget(post).then(t=>{if(turn===generation.current)open(t,'',true,origin??null);}).catch(error=>{if(turn===generation.current)setNotice(errorText(m,error,m.quoteUnverifiable));});};
 return <Context.Provider value={{ready,post,notice,index,entries,paragraphs,manual,openExisting:(e,origin)=>void openExisting(e,true,undefined,origin),openArticle}}>
  <div ref={root} data-comment-article data-comments-ready={ready} onClick={e=>{
   if(e.target instanceof Element&&e.target.closest('a,button,input,textarea,select,summary'))return;
   if(!getSelection()?.isCollapsed)return;
   const hits=placed.filter(entry=>entry.annotation.segments.some(segment=>{const range=annotationRange(root.current!,segment);return range&&Array.from(range.getClientRects()).some(r=>e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom);}));
   if(hits.length){begin();setChoices(hits);}
  }}>{children}</div>
  {pending&&<button ref={selectionButton} type="button" aria-label={m.selectionButtonLabel} title={m.selectionButtonTitle} {...stylex.props(styles.selectionIcon)} style={{left:pending.x,top:pending.y}}
   onPointerDown={event=>{if(event.pointerType==='mouse')event.preventDefault();}}
   onBlur={()=>{iconPointer.current=false;setPending(null);selectionGeneration.current++;}}
   onClick={event=>{const annotation=pending.annotation;const keyboard=event.detail===0;const turn=begin();setNotice('');void openRange(annotation,keyboard,turn);}}>
   <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 4V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10M7 13h7"/></svg>
  </button>}
  <style>{'::highlight(blog-comments){background:#f2da9c;color:inherit;}'}</style>
  {(choices.length>0||target||notice)&&<aside aria-label={m.popupLabel} {...stylex.props(styles.popup)}>
   <div {...stylex.props(styles.head)}><h2 ref={heading} tabIndex={-1} aria-label={m.targetLabel} {...stylex.props(styles.note)}>{m.heading}</h2><button {...stylex.props(styles.close)} type="button" onClick={close} aria-label={m.close}><span aria-hidden="true">×</span></button></div>
   {notice&&<p role="status" {...stylex.props(styles.note)}>{notice}</p>}
   {choices.map(e=><button key={e.id} type="button" {...stylex.props(styles.button)} onClick={event=>void openExisting(e,true,undefined,event.currentTarget)}>{m.discussion(e.number,e.comments+e.replies)}</button>)}
   {target&&<>{quote&&<blockquote lang="ja" {...stylex.props(styles.quote)}>{quote}</blockquote>}<CommentWidget key={target.key} target={target} session={getCommentSession()}/></>}
  </aside>}
 </Context.Provider>;
}
export function ParagraphComment({children}:{anchor?:string;children:ReactNode}){return children;}
export function ArticleComments(){
 const c=useContext(Context),locale=useLocale(),m=useMessages(commentMessages),publicHref=useRouterState({select:s=>s.location.publicHref}),enabled=annotationsEnabled(locale),[article,setArticle]=useState<CommentTarget|null>(null),[anchor,setAnchor]=useState(''),manualText=useRef<HTMLTextAreaElement>(null);
 useEffect(()=>{let alive=true;if(c)void commentTarget(c.post).then(t=>{if(alive)setArticle(t);});return()=>{alive=false;};},[c?.post.slug,c?.post.body]);
 if(!c)return null;const paragraph=c.paragraphs.find(p=>p.anchor===anchor)??c.paragraphs[0];
 const posted=c.entries.filter(e=>e.comments+e.replies>0);
 return <section aria-label={m.sectionLabel} {...stylex.props(styles.area)}>
  <div {...stylex.props(styles.actions)}><button type="button" disabled={!c.ready} {...stylex.props(styles.button)} data-article-comment-button onClick={e=>c.openArticle(e.currentTarget)}>{m.commentOnGithub}</button>{article&&<a href={article.searchUrl} target="_blank" rel="noopener noreferrer" {...stylex.props(styles.link)}>{m.findOnGithub}</a>}</div>
  {enabled?<p {...stylex.props(styles.note)}>{m.howTo}</p>:<p data-annotations-disabled {...stylex.props(styles.note)}>{m.enOnlyNote} <a href={switchHref(publicHref,'ja')} {...stylex.props(styles.link)}>{m.enOnlyLink}</a></p>}
  <p {...stylex.props(styles.note)}>{c.index.state==='unknown'?m.indexUnknown:c.index.state==='stale'?m.indexStale:posted.length?m.posted(posted.length):m.none}</p>
  {posted.map(e=><div key={e.id}><button type="button" {...stylex.props(styles.button)} onClick={event=>c.openExisting(e,event.currentTarget)}>{m.discussion(e.number,e.comments+e.replies)}</button><span {...stylex.props(styles.note)}>{m.revision(e.annotation.bodyRevision.slice(0,8))}</span><blockquote lang="ja" {...stylex.props(styles.quote)}>{e.annotation.quote}</blockquote><a href={e.url} {...stylex.props(styles.link)}>{m.viewOnGithub}</a></div>)}
  {enabled&&<details><summary>{m.rangeSummary}</summary><label>{m.paragraph}<select value={paragraph?.anchor??''} onChange={e=>{setAnchor(e.target.value);}} style={{display:'block',maxWidth:'100%',minHeight:44}}>{c.paragraphs.map(p=><option key={p.anchor} value={p.anchor}>{p.text.slice(0,40)}</option>)}</select></label>
   <label>{m.pickText}<textarea ref={manualText} readOnly value={paragraph?.text??''} rows={5} style={{width:'100%',boxSizing:'border-box'}}/></label>
   <button type="button" disabled={!c.ready||!paragraph} {...stylex.props(styles.button)} onClick={()=>{const text=manualText.current;if(text)c.manual(paragraph.anchor,text.selectionStart,text.selectionEnd);}}>{m.commentSelected}</button>
  </details>}
 </section>;
}
function CommentWidget({target,session}:{target:CommentTarget;session:string}) {
  const locale=useLocale(),m=useMessages(commentMessages);
  const ref=useRef<HTMLIFrameElement>(null),[height,setHeight]=useState(300),[link,setLink]=useState(target.searchUrl),[error,setError]=useState(false),[activeSession,setActiveSession]=useState(session);
  let src='';try{src=widgetUrl(target,activeSession,typeof location==='undefined'?target.backLink:location.href,locale);}catch{/* The URL may include a long OAuth session; never truncate it. */}
  useEffect(()=>{
    const handle=(event:MessageEvent)=>{
      if(event.origin!==GISCUS_ORIGIN||event.source!==ref.current?.contentWindow||!event.data||typeof event.data!=='object'||!event.data.giscus)return;
      const data=event.data.giscus;
      if(typeof data.resizeHeight==='number'&&Number.isFinite(data.resizeHeight))setHeight(Math.max(250,Math.min(12000,data.resizeHeight)));
      const url=discussionUrl(data.discussion?.url);if(url)setLink(url);
      if(data.signOut || (typeof data.error==='string'&&/Bad credentials|Invalid state value|State has expired/.test(data.error))) {clearCommentSession();setActiveSession('');}
      if(typeof data.error==='string'&&!data.error.includes('Discussion not found'))setError(true);
    };
    window.addEventListener('message',handle);return()=>window.removeEventListener('message',handle);
  },[]);
  return <section aria-label={m.targetLabel} {...stylex.props(styles.widget)}>
    <details {...stylex.props(styles.metadata)}><summary>{m.widgetSummary}</summary>{m.widgetNote(target.revision.slice(0,8))}</details>
    <a href={link} target="_blank" rel="noopener noreferrer" {...stylex.props(styles.link)}>{m.openOnGithub}</a>
    {error&&<p role="status" {...stylex.props(styles.note)}>{m.loadError}</p>}
    {!src&&<p role="status">{m.errors.too_long}</p>}
    {src&&<iframe ref={ref} src={src} title={m.iframeTitle} allow="clipboard-write" referrerPolicy="strict-origin-when-cross-origin" {...stylex.props(styles.frame)} style={{height}} />}
  </section>;
}
