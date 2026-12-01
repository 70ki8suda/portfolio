/** A shared marker is a range inside one paragraph, pinned by the paragraph's stable anchor. */
export type MarkerInput={anchor:string;start:number;end:number;quote:string;prefix:string;suffix:string};
export type Marker=MarkerInput&{id:string};
// 1,000 Japanese characters plus context stay inside the 4 KB request limit as UTF-8.
export const MARKER_CONTEXT=32,MARKER_QUOTE_MAX=1000;
const ANCHOR=/^p-[0-9a-f]{16}(-\d{1,4})?(-p){0,8}$/;

export function markerContext(text:string,start:number,end:number){
 return {prefix:text.slice(Math.max(0,start-MARKER_CONTEXT),start),suffix:text.slice(end,end+MARKER_CONTEXT)};
}
/** Shape and size only; whether it fits the article is `checkMarker`. */
export function parseMarkerInput(value:unknown):MarkerInput|null{
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const v=value as Record<string,unknown>,keys=Object.keys(v).sort().join();
 if(keys!=='anchor,end,prefix,quote,start,suffix')return null;
 const {anchor,start,end,quote,prefix,suffix}=v;
 if(typeof anchor!=='string'||!ANCHOR.test(anchor)||!Number.isInteger(start)||!Number.isInteger(end)||(start as number)<0||(end as number)<=(start as number)||(end as number)>1_000_000)return null;
 if(typeof quote!=='string'||!quote.length||quote.length>MARKER_QUOTE_MAX||typeof prefix!=='string'||prefix.length>MARKER_CONTEXT||typeof suffix!=='string'||suffix.length>MARKER_CONTEXT)return null;
 return {anchor,start:start as number,end:end as number,quote,prefix,suffix};
}
/** Exact offsets, quote and surrounding context. An edited paragraph has a new anchor, so nothing is ever re-placed by guesswork. */
export function checkMarker(m:MarkerInput,paragraphs:readonly {anchor:string;text:string}[]):boolean{
 const p=paragraphs.find(x=>x.anchor===m.anchor);
 if(!p||m.end>p.text.length||p.text.slice(m.start,m.end)!==m.quote)return false;
 const context=markerContext(p.text,m.start,m.end);
 return context.prefix===m.prefix&&context.suffix===m.suffix;
}
