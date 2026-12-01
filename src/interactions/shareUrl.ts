/** Opens X's own compose screen. Nothing is loaded from X and nothing is sent until the reader posts. */
export function xShareUrl(title:string,canonical:string){
 return 'https://x.com/intent/post?'+new URLSearchParams({text:title,url:canonical});
}
