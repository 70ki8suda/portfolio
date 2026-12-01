import {expect,test,type Page} from '@playwright/test';
// Needs the dev server started with INTERACTIONS_FIXTURE_ADMIN=1 (in-memory store, local editor).
const slug='frieren-and-solved-world',path=`/knowdes/${slug}`;
const bar=(page:Page)=>page.locator('[data-article-interactions]');
const like=(page:Page)=>bar(page).locator('button[aria-pressed]');
const count=(page:Page)=>bar(page).locator('[data-like-count]');
async function ready(page:Page){await page.goto(path);await expect(count(page)).not.toHaveText('—');}
async function select(page:Page,anchor:string,from:number,to:number){
 await page.evaluate(([anchor,from,to])=>{
  const p=document.getElementById(anchor as string)!;p.scrollIntoView({block:'center',behavior:'instant'});const walker=document.createTreeWalker(p,NodeFilter.SHOW_TEXT),range=document.createRange();let offset=0,started=false;
  while(walker.nextNode()){const node=walker.currentNode,length=node.textContent!.length;
   if(!started&&(from as number)<=offset+length){range.setStart(node,(from as number)-offset);started=true;}
   if((to as number)<=offset+length){range.setEnd(node,(to as number)-offset);break;}
   offset+=length;}
  const selection=window.getSelection()!;selection.removeAllRanges();selection.addRange(range);document.dispatchEvent(new Event('selectionchange'));
 },[anchor,from,to] as const);
}
const shared=(page:Page)=>page.evaluate(()=>[...((CSS as unknown as {highlights:Map<string,Iterable<Range>>}).highlights.get('shared-markers')??[])].map(r=>r.toString()));
async function clickShared(page:Page,quote:string){
 const point=await page.evaluate(quote=>{
  const range=[...((CSS as unknown as {highlights:Map<string,Iterable<Range>>}).highlights.get('shared-markers')??[])].find(r=>r.toString()===quote)!;
  (range.startContainer.parentElement as HTMLElement).scrollIntoView({block:'center',behavior:'instant'});
  const rects=[...range.getClientRects()],rect=rects.find(r=>r.width>6)!;return {x:rect.left+Math.min(rect.width/2,12),y:rect.top+rect.height/2,widths:rects.map(r=>Math.round(r.width))};
 },quote);
 await page.mouse.click(point.x,point.y);
}
for(const width of [1280,390])test.describe(`article interactions at ${width}`,()=>{
 test.use({viewport:{width,height:width===390?844:900}});
 test('a like counts once per browser, survives reload and repeated presses, and can be withdrawn',async({page,context})=>{
  await page.goto(path);
  await expect(bar(page)).toBeVisible();
  await ready(page);
  const base=Number(await count(page).textContent());
  await expect(like(page)).toHaveAttribute('aria-pressed','false');
  await like(page).click();
  await expect(count(page)).toHaveText(String(base+1));await expect(like(page)).toHaveAttribute('aria-pressed','true');
  await page.reload();await expect(count(page)).toHaveText(String(base+1));await expect(like(page)).toHaveAttribute('aria-pressed','true');
  const second=await context.newPage();await ready(second);
  await expect(count(second)).toHaveText(String(base+1));await expect(like(second)).toHaveAttribute('aria-pressed','true');
  // Stale tab: it still shows "liked", and asking for the same state again must not add one.
  const stale=await page.evaluate(async api=>{const r=await Promise.all(Array.from({length:5},()=>fetch(api,{method:'PUT',headers:{'Content-Type':'application/json'},body:'{"liked":true}'}).then(r=>r.json())));return r.map((x:{likes:number})=>x.likes);},`/api/article/${slug}/like`);
  expect(new Set(stale)).toEqual(new Set([base+1]));
  await like(second).click();await expect(count(second)).toHaveText(String(base));
  await like(second).dblclick();await expect(count(second)).toHaveText(String(base));
  await page.reload();await expect(count(page)).toHaveText(String(base));await expect(like(page)).toHaveAttribute('aria-pressed','false');
  await second.close();
 });
 test('an unknown count is shown as unknown, not as zero, and can be retried',async({page})=>{
  let failing=true;
  await page.route(`**/api/article/${slug}/interactions`,route=>failing?route.fulfill({status:503,body:'{}'}):route.continue());
  await page.goto(path);
  const retry=bar(page).getByRole('button',{name:'いいねの数を読み込み直す'});
  await expect(retry).toBeVisible();await expect(count(page)).toHaveText('—');await expect(like(page)).toBeDisabled();
  failing=false;await retry.click();
  await expect(count(page)).toHaveText(/^\d+$/);await expect(like(page)).toBeEnabled();
 });
 test('the share link opens X with only the title and canonical URL',async({page})=>{
  await page.goto(path);
  const link=bar(page).getByRole('link',{name:'Xで共有'});
  const href=new URL((await link.getAttribute('href'))!);
  expect(href.origin+href.pathname).toBe('https://x.com/intent/post');
  expect(href.searchParams.get('url')).toBe(`https://70ki8suda.com/knowdes/${slug}`);
  expect(href.searchParams.get('text')).toBe(await page.locator('h1').textContent());
  expect([...href.searchParams.keys()]).toEqual(['text','url']);
  await expect(link).toHaveAttribute('target','_blank');expect(await link.getAttribute('rel')).toContain('noopener');
 });
 test('only the editor can add and remove markers; every reader sees them and the article DOM is untouched',async({page,browser})=>{
  await ready(page);
  const first=page.locator('article p[id^="p-"]').first(),anchor=(await first.getAttribute('id'))!,text=(await first.textContent())!;
  const html=await page.locator('article').evaluate(a=>a.querySelector('[data-article-interactions]')!.previousElementSibling!.innerHTML.length);
  const authorMarks=await page.locator('article mark').count();
  await select(page,anchor,2,8);
  await expect(page.locator('[data-marker-action]')).toHaveCount(0);await expect(page.locator('[data-editor-mode]')).toHaveCount(0);
  await page.goto(`/auth/admin/login?next=${path}`);await expect(page).toHaveURL(new RegExp(path+'$'));
  await expect(page.locator('[data-editor-mode]')).toBeVisible();
  const before=(await shared(page)).length;
  const marked=page.locator('article p[id^="p-"]',{has:page.locator('mark')}).first(),markedAnchor=(await marked.getAttribute('id'))!,markedText=(await marked.textContent())!;
  const from=Math.max(0,markedText.indexOf((await marked.locator('mark').first().textContent())!)-3),to=markedText.length-2;
  for(const [a,start,end,quote] of [[anchor,2,8,text.slice(2,8)],[markedAnchor,from,to,markedText.slice(from,to)]] as const){
   await select(page,a,start,end);
   const add=page.locator('[data-marker-action="add"]');await expect(add).toBeVisible();
   // The comment icon and the marker button must both stay usable.
   const icon=page.locator('button[aria-label*="コメント"]').last();
   if(await icon.isVisible()){const m=(await add.boundingBox())!,c=(await icon.boundingBox())!;expect(m.x+m.width<=c.x||c.x+c.width<=m.x||m.y+m.height<=c.y||c.y+c.height<=m.y).toBe(true);}
   await add.click();
   await expect.poll(()=>shared(page)).toContain(quote);
  }
  expect(await first.textContent()).toBe(text);expect(await marked.textContent()).toBe(markedText);
  expect(await page.locator('article mark').count()).toBe(authorMarks);
  expect(await page.locator('article').evaluate(a=>a.querySelector('[data-article-interactions]')!.previousElementSibling!.innerHTML.length)).toBe(html);
  await page.reload();await ready(page);await expect.poll(()=>shared(page)).toContain(text.slice(2,8));
  const reader=await browser.newContext({viewport:{width,height:900}});const other=await reader.newPage();await ready(other);
  await expect.poll(()=>shared(other)).toContain(text.slice(2,8));
  await clickShared(other,text.slice(2,8));await expect(other.locator('[data-marker-action]')).toHaveCount(0);
  const denied=await other.evaluate(async api=>(await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).status,`/api/article/${slug}/markers`);
  expect(denied).toBe(403);await reader.close();
  // A removal offer can be withdrawn: by Escape, and by clicking anywhere else.
  await clickShared(page,text.slice(2,8));await expect(page.locator('[data-marker-action="remove"]')).toBeVisible();
  await page.keyboard.press('Escape');await expect(page.locator('[data-marker-action]')).toHaveCount(0);
  await clickShared(page,text.slice(2,8));await expect(page.locator('[data-marker-action="remove"]')).toBeVisible();
  await page.locator('h1').click();await expect(page.locator('[data-marker-action]')).toHaveCount(0);
  // Blank space after the last line of a paragraph whose marker runs to that line is not the marker.
  // (Only where that space really is the paragraph itself, not a control placed beside it.)
  const blank=await marked.evaluate(p=>{
   p.scrollIntoView({block:'center',behavior:'instant'});
   const range=document.createRange();range.selectNodeContents(p);const rects=range.getClientRects(),last=rects[rects.length-1],x=last.right+24,y=last.top+last.height/2;
   return x<p.getBoundingClientRect().right-4&&document.elementFromPoint(x,y)===p?{x,y}:null;
  });
  if(blank){await page.mouse.click(blank.x,blank.y);await expect(page.locator('[data-marker-action]')).toHaveCount(0);}
  for(const quote of [text.slice(2,8),markedText.slice(from,to)]){
   await clickShared(page,quote);await page.locator('[data-marker-action="remove"]').click();
   await expect.poll(()=>shared(page)).not.toContain(quote);
  }
  expect((await shared(page)).length).toBe(before);
  expect(await page.locator('article mark').count()).toBe(authorMarks);
  await page.locator('[data-editor-end]').click();await expect(page.locator('[data-editor-mode]')).toHaveCount(0);
  await page.reload();await ready(page);await expect(page.locator('[data-editor-mode]')).toHaveCount(0);
 });
 test('the footer login link returns to the page it was pressed on, as the editor',async({page})=>{
  await ready(page);await expect(page.locator('[data-editor-mode]')).toHaveCount(0);
  const link=page.locator('footer [data-admin-login]');await link.scrollIntoViewIfNeeded();await expect(link).toBeVisible();
  const box=(await link.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
  await link.click();await expect(page).toHaveURL(new RegExp(path+'$'));
  await expect(page.locator('[data-editor-mode]')).toBeVisible();
  await page.locator('[data-editor-end]').click();await expect(page.locator('[data-editor-mode]')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 });
 test('a marker can cross a line break inside one paragraph',async({page})=>{
  await page.goto('/auth/admin/login?next=/knowdes/kukai-heart-sutra-ai-simulation-quantum');
  await expect(bar(page).locator('[data-like-count]')).not.toHaveText('—');
  const found=await page.evaluate(()=>{const p=[...document.querySelectorAll<HTMLElement>('article p[id^="p-"]')].find(p=>/\S\n\S/.test(p.textContent??''));if(!p)return null;const at=p.textContent!.search(/\n/);return {anchor:p.id,start:Math.max(0,at-3),end:at+4,quote:p.textContent!.slice(Math.max(0,at-3),at+4)};});
  expect(found).not.toBeNull();
  await select(page,found!.anchor,found!.start,found!.end);
  await page.locator('[data-marker-action="add"]').click();
  await expect.poll(()=>shared(page)).toContain(found!.quote);
  await clickShared(page,found!.quote);await page.locator('[data-marker-action="remove"]').click();
  await expect.poll(()=>shared(page)).not.toContain(found!.quote);
 });
});
