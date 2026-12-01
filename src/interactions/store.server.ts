export type StoredMarker={id:string;slug:string;anchor:string;start:number;end:number;quote:string;prefix:string;suffix:string;sourceHash:string;createdAt:number};
/** HTTP logic depends on this, not on D1, so every rule is testable without a database. */
export interface InteractionStore {
 /** Moves one reader's like to the desired state and returns the article's count. */
 setLike(slug:string,readerHash:string,liked:boolean,now:number):Promise<number>;
 likeState(slug:string,readerHash:string|null):Promise<{likes:number;liked:boolean}>;
 markers(slug:string):Promise<StoredMarker[]>;
 /** The same range in the same article is one marker; the existing row is returned. */
 addMarker(marker:StoredMarker):Promise<StoredMarker>;
 removeMarker(slug:string,id:string):Promise<void>;
 /** True while the bucket is within its limit. Buckets are opaque hashes, never addresses. */
 hit(bucket:string,limit:number,expires:number,now:number):Promise<boolean>;
}

export function memoryStore():InteractionStore {
 const likes=new Set<string>(),markers=new Map<string,StoredMarker>(),rate=new Map<string,{count:number;expires:number}>();
 const count=(slug:string)=>[...likes].filter(k=>k.startsWith(slug+'\n')).length;
 return {
  async setLike(slug,reader,liked){const key=slug+'\n'+reader;if(liked)likes.add(key);else likes.delete(key);return count(slug);},
  async likeState(slug,reader){return {likes:count(slug),liked:reader!==null&&likes.has(slug+'\n'+reader)};},
  async markers(slug){return [...markers.values()].filter(m=>m.slug===slug).sort((a,b)=>a.createdAt-b.createdAt||a.id.localeCompare(b.id));},
  async addMarker(m){
   const same=[...markers.values()].find(x=>x.slug===m.slug&&x.anchor===m.anchor&&x.start===m.start&&x.end===m.end);
   if(same)return same;
   markers.set(m.id,{...m});return {...m};
  },
  async removeMarker(slug,id){if(markers.get(id)?.slug===slug)markers.delete(id);},
  async hit(bucket,limit,expires,now){
   for(const [k,v] of rate)if(v.expires<=now)rate.delete(k);
   const row=rate.get(bucket)??{count:0,expires};row.count++;rate.set(bucket,row);return row.count<=limit;
  },
 };
}

type Row={id:string;slug:string;anchor:string;start:number;end:number;quote:string;prefix:string;suffix:string;source_hash:string;created_at:number};
const fromRow=(r:Row):StoredMarker=>({id:r.id,slug:r.slug,anchor:r.anchor,start:r.start,end:r.end,quote:r.quote,prefix:r.prefix,suffix:r.suffix,sourceHash:r.source_hash,createdAt:r.created_at});

// The part of Cloudflare's D1 binding used here (this project declares Worker bindings locally).
interface D1Statement {bind(...values:unknown[]):D1Statement;all<T>():Promise<{results:T[]}>;run():Promise<unknown>}
export interface D1Database {prepare(sql:string):D1Statement;batch<T>(statements:D1Statement[]):Promise<{results:T[]}[]>}

/** Every write is one statement or one transactional batch; uniqueness lives in the schema. */
export function d1Store(db:D1Database):InteractionStore {
 const total=(slug:string)=>db.prepare('SELECT COUNT(*) AS n FROM likes WHERE slug=?1').bind(slug);
 return {
  async setLike(slug,reader,liked,now){
   const write=liked
    ?db.prepare('INSERT OR IGNORE INTO likes (slug,reader_hash,created_at) VALUES (?1,?2,?3)').bind(slug,reader,now)
    :db.prepare('DELETE FROM likes WHERE slug=?1 AND reader_hash=?2').bind(slug,reader);
   const [,counted]=await db.batch<{n:number}>([write,total(slug)]);
   return counted.results[0].n;
  },
  async likeState(slug,reader){
   const [counted,mine]=await db.batch<{n:number}>([total(slug),db.prepare('SELECT COUNT(*) AS n FROM likes WHERE slug=?1 AND reader_hash=?2').bind(slug,reader??'')]);
   return {likes:counted.results[0].n,liked:reader!==null&&mine.results[0].n===1};
  },
  async markers(slug){
   const {results}=await db.prepare('SELECT * FROM markers WHERE slug=?1 ORDER BY created_at,id').bind(slug).all<Row>();
   return results.map(fromRow);
  },
  async addMarker(m){
   const [,found]=await db.batch<Row>([
    db.prepare('INSERT OR IGNORE INTO markers (id,slug,anchor,start,"end",quote,prefix,suffix,source_hash,created_at) VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10)').bind(m.id,m.slug,m.anchor,m.start,m.end,m.quote,m.prefix,m.suffix,m.sourceHash,m.createdAt),
    db.prepare('SELECT * FROM markers WHERE slug=?1 AND anchor=?2 AND start=?3 AND "end"=?4').bind(m.slug,m.anchor,m.start,m.end),
   ]);
   return fromRow(found.results[0]);
  },
  async removeMarker(slug,id){await db.prepare('DELETE FROM markers WHERE slug=?1 AND id=?2').bind(slug,id).run();},
  async hit(bucket,limit,expires,now){
   const [,row]=await db.batch<{count:number}>([
    db.prepare('DELETE FROM rate WHERE expires<=?1').bind(now),
    db.prepare('INSERT INTO rate (bucket,count,expires) VALUES (?1,1,?2) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket,expires),
   ]);
   return row.results[0].count<=limit;
  },
 };
}
