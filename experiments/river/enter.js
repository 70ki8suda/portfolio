const en=document.documentElement.lang==='en'
const labels=en?['Walk forward','Walk back']:['前進','後退']
document.querySelectorAll('nav button').forEach((button,i)=>button.setAttribute('aria-label',labels[i]))

import('./city.js').then(({settled})=>settled).then(()=>{
 document.body.dataset.ready='true'
}).catch(error=>{
 console.error(error)
 document.getElementById('status').textContent=en
  ? 'Could not load the scene. Check your connection and WebGL 2 support, then reload.'
  : '街を表示できませんでした。通信環境とWebGL 2の対応を確認し、再読み込みしてください。'
})
