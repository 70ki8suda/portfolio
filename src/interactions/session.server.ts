const encoder=new TextEncoder();
const b64=(b:ArrayBuffer)=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/=/g,'').replace(/\+/g,'-').replace(/\//g,'_');
export const SESSION_MS=12*3600_000;
async function sign(key:string,subject:string,expires:number){
 const k=await crypto.subtle.importKey('raw',encoder.encode(key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 return b64(await crypto.subtle.sign('HMAC',k,encoder.encode(`kn-editor-v1\n${subject}\n${expires}`)));
}
/** Issued only after the Access assertion has been verified for the fixed owner. */
export async function issueSession(key:string,subject:string,now:number){
 const expires=now+SESSION_MS;return `v1.${expires}.${await sign(key,subject,expires)}`;
}
/** The subject is not in the token: it must match the configured owner to verify at all. */
export async function readSession(key:string|undefined,token:string|null,subject:string|undefined,now:number){
 if(!key||key.length<32||!subject||!token||token.length>200)return false;
 const m=/^v1\.(\d{1,16})\.([\w-]{43})$/.exec(token);if(!m)return false;
 const expires=Number(m[1]);if(!Number.isSafeInteger(expires)||expires<=now||expires>now+SESSION_MS)return false;
 const expected=await sign(key,subject,expires);let diff=0;
 for(let i=0;i<expected.length;i++)diff|=expected.charCodeAt(i)^m[2].charCodeAt(i);
 return diff===0;
}
