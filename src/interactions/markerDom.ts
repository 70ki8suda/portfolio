import {annotationRange} from '../blog/annotationDom';
import {checkMarker,type Marker} from './markers';

export const MARKER_HIGHLIGHT='shared-markers';
type Registry={set(name:string,value:unknown):void;delete(name:string):void};
const registry=()=>(globalThis.CSS as unknown as {highlights?:Registry}|undefined)?.highlights;
const paragraphs=(root:HTMLElement)=>Array.from(root.querySelectorAll<HTMLElement>('p[id^="p-"]'));

/**
 * Shared markers are painted with the CSS Custom Highlight API, like comment highlights: the article's
 * DOM is never changed, so React's nodes, comment ranges and author marks are untouched. A marker whose
 * quote and context are not at its offsets in the rendered paragraph is skipped, never moved.
 */
export function showMarkers(root:HTMLElement,markers:readonly Marker[]){
 const all=paragraphs(root).map(p=>({anchor:p.id,text:p.textContent??''})),ranges:Range[]=[],placed:string[]=[],skipped:string[]=[];
 for(const marker of markers){
  const range=checkMarker(marker,all)?annotationRange(root,marker):null;
  if(range){ranges.push(range);placed.push(marker.id);}else skipped.push(marker.id);
 }
 const highlights=registry(),Highlight=(globalThis as unknown as {Highlight?:new(...ranges:Range[])=>unknown}).Highlight;
 highlights?.delete(MARKER_HIGHLIGHT);
 if(highlights&&Highlight&&ranges.length)highlights.set(MARKER_HIGHLIGHT,new Highlight(...ranges));
 return {placed,skipped,supported:!!(highlights&&Highlight)};
}
export const hideMarkers=()=>registry()?.delete(MARKER_HIGHLIGHT);

/** The marker under a click, found from the caret position because highlights are not elements. */
export function markerAtPoint(root:HTMLElement,markers:readonly Marker[],x:number,y:number):Marker|null{
 const doc=document as Document&{caretPositionFromPoint?(x:number,y:number):{offsetNode:Node;offset:number}|null;caretRangeFromPoint?(x:number,y:number):Range|null};
 const position=doc.caretPositionFromPoint?.(x,y),legacy=position?null:doc.caretRangeFromPoint?.(x,y);
 const node=position?.offsetNode??legacy?.startContainer,inside=position?.offset??legacy?.startOffset;
 if(!node||inside===undefined)return null;
 const element=node.nodeType===Node.ELEMENT_NODE?node as Element:node.parentElement,p=element?.closest<HTMLElement>('p[id^="p-"]');
 if(!p||!root.contains(p))return null;
 const before=document.createRange();before.selectNodeContents(p);before.setEnd(node,inside);
 const offset=before.toString().length,all=[{anchor:p.id,text:p.textContent??''}];
 // The caret snaps to the nearest character, so a click in the blank space after a line would
 // otherwise count as a click on the marker that ends there. The point must be on the painted text.
 const painted=(m:Marker)=>{const range=annotationRange(root,m);return !!range&&Array.from(range.getClientRects()).some(r=>r.left<=x&&x<=r.right&&r.top<=y&&y<=r.bottom);};
 return markers.find(m=>m.anchor===p.id&&m.start<=offset&&offset<=m.end&&checkMarker(m,all)&&painted(m))??null;
}
