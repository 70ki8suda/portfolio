// The feet, not the swaying camera, own the position used for collisions.
export function walker(camera,walkable){
 const feet=camera.position.clone()
 const height=feet.y
 let vx=0,vz=0,stride=0,weight=0,clock=0
 return (dt,forward,right,yaw,pitch,reduced,stopOnRelease=false)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const speed=3/Math.max(1,Math.hypot(forward,right))
  const stopped=stopOnRelease&&!forward&&!right
  if(stopped)weight=0
  const response=reduced||stopped ? 1 : 1-Math.exp(-dt*(forward||right ? 13 : 24))
  vx+=(speed*(right*c-forward*s)-vx)*response
  vz+=(speed*(-forward*c-right*s)-vz)*response
  if(Math.abs(vx)<.001)vx=0
  if(Math.abs(vz)<.001)vz=0
  const x=feet.x+vx*dt,z=feet.z+vz*dt
  if(walkable(x,feet.z,feet))feet.x=x
  else vx=0
  if(walkable(feet.x,z,feet))feet.z=z
  else vz=0

  // Settle when blocked. One full cycle is a left step and a right step.
  const pace=Math.hypot(vx,vz)/3
  stride+=dt*pace*6.65
  weight+=(pace-weight)*(1-Math.exp(-dt*16))
  clock+=dt
  const sway=reduced ? 0 : Math.sin(stride)*weight
  const rise=reduced ? 0 : .015*Math.sin(stride*2)*weight+.0028*Math.sin(clock*1.62)*(1-weight)
  camera.position.set(feet.x+.012*sway*c,height+rise,feet.z-.012*sway*s)
  camera.rotation.set(pitch,yaw,-.0022*sway,'YXZ')
 }
}

// A passing character may close the gap between frames. Always allow
// retreat in that case, while still refusing a step towards the character.
export function clearance(x,z,from,actor,radius){
 const distance=Math.hypot(x-actor.x,z-actor.z)
 return distance>radius || (from!=null && distance>Math.hypot(from.x-actor.x,from.z-actor.z))
}

// Touch and keyboard have independent ownership. A captured pointer may leave
// the button before the browser delivers pointerup (or lose focus altogether).
export function walkButtons(buttons){
 const held=new Map()
 function release({pointerId}){
  const button=held.get(pointerId)
  if(!button)return
  held.delete(pointerId)
  if(![...held.values()].includes(button))button.removeAttribute('data-held')
 }
 function reset(){
  for(const pointerId of held.keys())release({pointerId})
 }
 for(const button of buttons){
  button.oncontextmenu=e=>e.preventDefault()
  button.onpointerdown=e=>{
   if(e.button!==0)return
   button.setPointerCapture(e.pointerId)
   held.set(e.pointerId,button)
   button.dataset.held=''
  }
  button.onpointermove=e=>{
   if(!held.has(e.pointerId))return
   const box=button.getBoundingClientRect()
   if(!e.buttons||e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)release(e)
  }
  button.onlostpointercapture=release
 }
 window.addEventListener('pointerup',release,true)
 window.addEventListener('pointercancel',release,true)
 return {reset,pressed:i=>buttons[i].hasAttribute('data-held')}
}
