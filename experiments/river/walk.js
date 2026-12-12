// The feet, not the swaying camera, own the position used for collisions.
export function walker(camera,walkable){
 const feet=camera.position.clone()
 const height=feet.y
 let vx=0,vz=0,stride=0,weight=0,clock=0
 return (dt,forward,right,yaw,pitch,reduced)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  const speed=3/Math.max(1,Math.hypot(forward,right))
  const response=reduced ? 1 : 1-Math.exp(-dt*(forward||right ? 13 : 24))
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
