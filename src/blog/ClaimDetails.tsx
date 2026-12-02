import {useState} from 'react';
import {Link} from '@tanstack/react-router';
import * as stylex from '@stylexjs/stylex';
import type {GraphData,GraphNode} from './graphTypes';
import {originalAnchor} from './claimPreview';
import {graph} from '../styles/graph.stylex';
import {useMessages} from '../i18n/messages';
import {graphMessages} from './graph.messages';
import {LangText} from './graphDisplay';
import type {GraphLang} from './graphOverlay';
const clip=(text:string,max:number)=>text.length>max?text.slice(0,max)+'…':text;
/** The same detail content in the map and in an article. No scene/camera dependency. */
export function ClaimDetails({data,id,onSelect,onSelectConcept,lang}:{data:GraphData;id:string;onSelect:(id:string)=>void;onSelectConcept?:(id:string)=>void;lang:GraphLang}) {
 const m=useMessages(graphMessages);
 const stanceLabels={source:m.stanceSource,author:m.stanceAuthor,critic:m.stanceCritic,mixed:m.stanceMixed};
 const sectionOf=(node:GraphNode)=>node.section?<LangText lang={lang.node(node.id)}>{node.section}</LangText>:m.intro;
 const title=(slug:string)=><LangText lang={lang.article(slug)}>{articles.get(slug)?.title}</LangText>;
 const conceptLabel=(tag:string)=>{const c=data.concepts.find(c=>c.id===tag);return c?<LangText lang={lang.concept(c.id)}>{c.label}</LangText>:tag;};
 const [expanded,setExpanded]=useState(false);
 const endpoints=new Set(data.edges.flatMap(e=>[e.source,e.target]));
 const nodes=new Map(data.nodes.filter(n=>endpoints.has(n.id)).map(n=>[n.id,n])),articles=new Map(data.articles.map(a=>[a.slug,a]));
 const summaries=data.claims?.summaries,selected=nodes.get(id),links=data.claims?.links;
 if(!selected||!summaries||!links)return null;
 const row=(node:GraphNode,_focus:boolean,extra:string)=><li key={node.id} {...stylex.props(graph.row)}><button type="button" {...stylex.props(graph.rowButton)} onClick={()=>onSelect(node.id)}><span {...stylex.props(graph.rowMeta)}>{title(node.slug)} · {sectionOf(node)} · {extra}</span><span lang={lang.node(node.id)} {...stylex.props(graph.rowText)}>{clip(node.text,84)}</span></button></li>;
 const items=links.neighbors[id];
 const candidates=<section aria-label={m.candidateAria}>
  <h3 {...stylex.props(graph.groupHeading)}>{m.groupExploratory} · {items.length}</h3>
  <p {...stylex.props(graph.note)}>{m.exploratoryNote(!items.length)}</p>
  <ul {...stylex.props(graph.rows)}>{items.map(item=>{const node=nodes.get(item.id)!;return <li key={node.id} {...stylex.props(graph.row)}>
   <button type="button" {...stylex.props(graph.rowButton)} onClick={()=>onSelect(node.id)}><span {...stylex.props(graph.rowMeta)}>{title(node.slug)} · {m.bgeScore(item.score.toFixed(2))}</span><span lang={lang.node(node.id)} {...stylex.props(graph.rowText)}>{clip(node.text,84)}</span></button>
   <details><summary {...stylex.props(graph.textButton)}>{m.readClaimAndConditions}</summary><blockquote lang={lang.node(node.id)} {...stylex.props(graph.quote)}>{node.text}</blockquote>
    <p lang={lang.claim(node.id)} {...stylex.props(graph.note)}>{m.speaker(summaries[node.id].speaker)}</p>{summaries[node.id].conditions.map((c,i)=><p key={i} lang={lang.claim(node.id)} {...stylex.props(graph.note)}>{c}</p>)}
    <Link to="/knowdes/$slug" params={{slug:node.slug}} hash={originalAnchor(data,node)} {...stylex.props(graph.readLink)}>{m.readCandidateSource}</Link>
   </details></li>;})}</ul>
 </section>;
 return <>
      <p {...stylex.props(graph.meta)}><span {...stylex.props(graph.metaStrong)}>{title(selected.slug)}</span><br />{sectionOf(selected)}</p>
      <blockquote lang={lang.node(selected.id)} {...stylex.props(graph.quote, !expanded && graph.clamp)}>{selected.text}</blockquote>
      {selected.text.length > 150 && <button type="button" {...stylex.props(graph.textButton)} aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? m.collapse : m.showAll}</button>}
      {(selected.context || selected.stance) && <p {...stylex.props(graph.note)}>{selected.stance ? m.stanceSentence(stanceLabels[selected.stance]) : ''}<LangText lang={lang.node(selected.id)}>{selected.context ?? ''}</LangText>{selected.kind === 'quote' ? m.quoteParagraph : ''}</p>}
      {summaries?.[selected.id] && <section aria-label={m.evidenceLabel}>
        <p lang={lang.claim(selected.id)} {...stylex.props(graph.note)}>{m.speaker(summaries![selected.id].speaker)}</p>
        {summaries![selected.id].conditions.map((c, i) => <p key={i} lang={lang.claim(selected.id)} {...stylex.props(graph.note)}>{c}</p>)}
        <details><summary {...stylex.props(graph.textButton)}>{m.readEvidence(summaries![selected.id].evidence.length)}</summary>
          {summaries![selected.id].evidence.map((e, i) => <div key={`${e.anchor}:${i}`}><blockquote lang={lang.quote(e.text)} {...stylex.props(graph.quote, e.kind === 'block' && graph.sourceBlock)}>{e.text}</blockquote>
            <Link to="/knowdes/$slug" params={{slug:selected.slug}} hash={e.anchor} {...stylex.props(graph.readLink)}>{e.kind === 'block' ? m.toBlock : m.toPlace}</Link></div>)}
        </details>
      </section>}
      {!!summaries?.[selected.id]?.relatedPoints?.length && <details><summary {...stylex.props(graph.textButton)}>{m.relatedPoints}</summary>
        {summaries![selected.id].relatedPoints!.map((p,i)=><section key={i}>
          <p lang={lang.claim(selected.id)} {...stylex.props(graph.meta)}>{p.text}</p><p lang={lang.claim(selected.id)} {...stylex.props(graph.note)}>{m.speaker(p.speaker)}</p>
          {p.conditions.map((c,j)=><p key={j} lang={lang.claim(selected.id)} {...stylex.props(graph.note)}>{c}</p>)}
          {p.evidence.map((e,j)=><div key={j}><blockquote lang={lang.quote(e.text)} {...stylex.props(graph.quote, e.kind === 'block' && graph.sourceBlock)}>{e.text}</blockquote>
            <Link to="/knowdes/$slug" params={{slug:selected.slug}} hash={e.anchor} {...stylex.props(graph.readLink)}>{m.toRelatedSource}</Link></div>)}
        </section>)}
      </details>}
      <ul {...stylex.props(graph.chips)} aria-label={m.conceptsOfClaim}>{selected.tags.map(tag=><li key={tag}>{onSelectConcept?<button type="button" {...stylex.props(graph.chip)} onClick={()=>onSelectConcept(tag)}>{conceptLabel(tag)}</button>:<Link to="/knowdes" search={{view:'graph',concept:tag}} {...stylex.props(graph.chip)}>{conceptLabel(tag)}</Link>}</li>)}</ul>
      <Link to="/knowdes/$slug" params={{ slug: selected.slug }} hash={originalAnchor(data, selected)} {...stylex.props(graph.readLink)}>{m.readOriginal} <span aria-hidden="true">{m.arrow}</span></Link>
      {candidates}
      {<details><summary {...stylex.props(graph.textButton)}>{m.rawNeighbors}</summary>
        <p {...stylex.props(graph.note)}>{m.rawNeighborsNote}</p>
        <ul {...stylex.props(graph.rows)}>{(data.semanticNeighbors[selected.id]??[]).map(item=>{const node=nodes.get(item.id);return node?row(node,false,m.cosine(item.score.toFixed(2))):null;})}</ul>
      </details>}
 </>;
}
