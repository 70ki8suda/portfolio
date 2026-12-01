import {unified} from 'unified';
import remarkParse from 'remark-parse';
import remarkGfm from 'remark-gfm';
import {extractParagraphs} from '../blog/paragraphs';
import {findVisiblePost,visiblePostSourceHash} from '../blog/content.server';
import type {InteractionPost} from './http.server';

type Node={type:string;value?:string;children?:Node[];data?:{hProperties?:{id?:unknown}}};
// What the browser reports as a paragraph's `textContent`: text and inline code, soft line breaks kept,
// nothing for images, hard breaks, footnote references or raw HTML.
const rendered=(node:Node):string=>node.type==='text'||node.type==='inlineCode'?node.value??'':['image','imageReference','break','footnoteReference','html'].includes(node.type)?'':(node.children??[]).map(rendered).join('');
/**
 * Paragraphs keyed by the page's anchors, with the text exactly as it is rendered. Anchors are hashes of
 * whitespace-normalized text, but offsets are counted by the browser in the rendered text, so the two
 * must not be mixed: a line break inside a paragraph is one character here, as it is in the DOM.
 */
export function renderedParagraphs(body:string){
 const tree=unified().use(remarkParse).use(remarkGfm).parse(body);extractParagraphs(tree,true);
 const out:{anchor:string;text:string}[]=[];
 const visit=(node:Node)=>{
  if(node.type==='paragraph'&&typeof node.data?.hProperties?.id==='string')out.push({anchor:node.data.hProperties.id,text:rendered(node)});
  else for(const child of node.children??[])visit(child);
 };
 visit(tree as unknown as Node);return out;
}
const cache=new Map<string,InteractionPost>();
/** Only posts a reader can open take interactions. Paragraphs come from the same walk the page uses for anchors. */
export async function interactionPost(slug:string):Promise<InteractionPost|undefined>{
 const post=findVisiblePost(slug);if(!post)return undefined;
 const sourceHash=await visiblePostSourceHash(slug);if(!sourceHash)return undefined;
 const hit=cache.get(slug);if(hit?.sourceHash===sourceHash)return hit;
 const paragraphs=renderedParagraphs(post.body);
 const value={slug,sourceHash,paragraphs};cache.set(slug,value);return value;
}
