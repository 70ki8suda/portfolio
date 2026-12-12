// The same travelling gust reaches wood, grass and flowers at different times.
// Only tips flex. Fixed roots and sheltered shop interiors keep their positions.
export function breeze(material,type,time){
 const compile=material.onBeforeCompile
 const cache=material.customProgramCacheKey()
 const crown=type.startsWith('canopy')
 const trailing=type==='canopyTrail'
 const bend=type.startsWith('sprig') ? 'position.y' : type.startsWith('herb') ? 'position.y*2.' : type.startsWith('bloom') ? 'position.y' : crown ? (trailing?'1.-position.y':'position.y') : 'position.y+.5'
 const amount=type.startsWith('sprig') ? .094 : type.startsWith('herb') ? .024 : crown ? .038 : type==='blade' ? .32 : .19
 material.customProgramCacheKey=()=>cache+type
 material.onBeforeCompile=function(s,renderer){
  compile.call(this,s,renderer)
  s.uniforms.airTime=time
  s.vertexShader='uniform float airTime;\n'+s.vertexShader.replace('#include <project_vertex>',`
   vec3 base=instanceMatrix[3].xyz;
   float phase=dot(base.xz,vec2(.33,.69))+airTime*2.2;
   float gust=smoothstep(-.72,.95,sin(phase*.47)+.42*cos(phase*.81));
   float flutter=sin(phase*2.37+base.x*2.1+airTime+position.x);
   float tip=clamp(${bend},0.,1.);
   mat3 axes=mat3(instanceMatrix);
   float len=length(axes[1]);
   float bow=${amount}*tip*tip*len*(.17+.83*gust)*step(base.x,7.);
   vec3 drift=vec3(.49+.25*flutter,-.095,-.73+.54*sin(phase)+.18*flutter)*bow;
   // Invert rotation and non-uniform scale before the normal instance transform.
   transformed+=(drift*axes)/vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
   #include <project_vertex>
  `)
 }
}
