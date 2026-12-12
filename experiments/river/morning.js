import {textures} from './assets.js'
import * as T from 'three'

// Use the same finish and joint pattern for sunlight and reflected light.
const paving = `
 vec2 slab(vec2 p) {
   p.y += .46*mod(floor(p.x/.87),2.);
   return p/vec2(.87,1.32);
 }
 float joint(vec2 p) {
   vec2 d=abs(fract(slab(p))-.5);
   vec2 aa=max(fwidth(p)/vec2(.87,1.32),vec2(.001));
   vec2 line=1.-smoothstep(vec2(.001),vec2(.005)+aa,.5-d);
   return max(line.x*.012/(.012+aa.x),line.y*.012/(.012+aa.y));
 }
 float hash(vec2 p) {
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noiseField(vec2 p) {
   vec2 a=floor(p), t=smoothstep(vec2(0.),vec2(1.),fract(p));
   return mix(mix(hash(a),hash(a+vec2(1,0)),t.x),
              mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),t.x),t.y);
 }
 float pool(vec2 p) {
   float hollow=noiseField(p*.73)*.68+noiseField(p*2.81)*.22+noiseField(p*9.)*.10;
   float grainHeight=texture2D(grain,p*.32).r-.666;
   // Shallow depressions retain water on some slabs after the
   // surrounding stone dries. The edge follows the grain of the stone.
   float level=hollow+grainHeight*2.2+.144*(hash(floor(slab(p)))-.5);
   return smoothstep(.515,.635,level);
 }
 float shade(vec2 p) {
   return texture2D(occlusion,(p-vec2(-4.8,31.))/vec2(12.8,-122.)).r;
 }
`
function worldPosition(source){
 return 'varying vec3 ground;\n'+source.replace('void main() {','void main() { ground=(modelMatrix*vec4(position,1.)).xyz;')
}
export function finishPaving(floor,mirror,roughnessMap,normalMap){
 const occlusion=textures.load(new URL('./shade.png',import.meta.url).href)
 const uniforms={occlusion:{value:occlusion},grain:{value:roughnessMap},stone:{value:normalMap}}
 const header='uniform sampler2D grain,stone,occlusion; varying vec3 ground;\n'+paving
 floor.material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=worldPosition(s.vertexShader)
  s.fragmentShader=header+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 p=ground.xz;
   float stoneTone=hash(floor(slab(p)));
   float wet=pool(p);
   float grit=texture2D(grain,p*1.47).r-.66;
   float seam=joint(p);
   float rim=joint(p+vec2(.006,.004))-joint(p-vec2(.006,.004));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.44,.37),.47);
   diffuseColor.rgb*=shade(p)*(.64+.43*stoneTone+1.33*grit)*(1.-(.72+grit)*seam+.22*rim)*(1.-.35*wet);
   // Two brushed inlays and a row of inset studs stay flush with the wet paving.
   float dx=abs(p.x-3.87);
   float aa=max(.001,fwidth(p.x));
   float metal=1.-smoothstep(.009,.012+aa,abs(dx-.046));
   // Foreshortening along the path can hide several studs in one pixel.
   float footprint=max(aa,fwidth(p.y));
   float studs=1.-smoothstep(.013,.018+footprint,length(vec2(abs(p.x+1.29)-.041,mod(p.y,.101)-.05)));
   float detail=1.-smoothstep(.01,.052,aa);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.72,.52),metal*detail);
   diffuseColor.rgb*=1.-.73*studs*(1.-smoothstep(.01,.052,footprint));
   float shop=exp(-.64*abs(p.y+7.))+exp(-.64*abs(p.y+56.));
   diffuseColor.rgb+=vec3(1.,.51,.19)*smoothstep(4.,8.,p.x)*(.09+.57*shop)*shade(p);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+.23-.64*wet+.28*seam,.23,.95);
  `).replace('#include <normal_fragment_maps>',`
   #include <normal_fragment_maps>
   // Paired slopes on the stone arrises, fading out below pixel scale.
   vec2 dist=(fract(slab(p)+.5)-.5)*vec2(.87,1.32);
   vec2 slope=sign(dist)*smoothstep(vec2(.001),vec2(.004),abs(dist))
     *(1.-smoothstep(vec2(.004),vec2(.011),abs(dist)))
     *(1.-smoothstep(vec2(.004),vec2(.019),fwidth(p)));
   normal=normalize(normal-mat3(viewMatrix)*vec3(slope.x,0.,slope.y)*.28);
  `)
 }
 if(!mirror)return
 Object.assign(mirror.material.uniforms,uniforms)
 mirror.material.vertexShader=worldPosition(mirror.material.vertexShader)
 mirror.material.fragmentShader=header+mirror.material.fragmentShader
  .replace('texture2DProj( tDiffuse, vUv )',
   'texture2D(tDiffuse,vUv.xy/vUv.w+(texture2D(stone,ground.xz*.32).xy-.5)*vec2(.018,.049))')
  .replace('#include <tonemapping_fragment>',`
   float grazing=pow(1.-clamp(normalize(cameraPosition-ground).y,0.,1.),3.);
   float rain=1.-smoothstep(-1.6,5.3,ground.x);
   float film=.004+(.295+.119*rain+.158*grazing)*pool(ground.xz)+.015*grazing;
   gl_FragColor.a=film*(1.-.86*joint(ground.xz))*shade(ground.xz);
   #include <tonemapping_fragment>
  `)
}

// The corona is in world space, so the roof, leaves and train occlude it.
export function sunrise(scene,sun){
 const axis=sun.position.clone().sub(sun.target.position).normalize()
 const sky=new T.Mesh(new T.SphereGeometry(230,48,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{axis:{value:axis}},
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 dir;uniform vec3 axis;
  void main(){
   vec3 d=normalize(dir);
   float x=length(axis-d);
   vec3 sky=mix(vec3(1.3,1.14,.91),vec3(.32,.61,.93),smoothstep(.05,.85,d.y));
   gl_FragColor=vec4(sky+vec3(1.,.70,.34)*(.12/(x+.005)),1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 }))
 scene.add(sky)
 const disc=new T.Mesh(new T.PlaneGeometry(124,124),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;void main(){
   float d=length(v-.5);
   float f=pow(max(0.,1.-2.*d),4.);
   gl_FragColor=vec4(1.,.75,.4,.47*f+1.08*exp(-d*43.)+1.-smoothstep(.005,.008,d));
  }`
 }))
 disc.position.copy(axis).multiplyScalar(115)
 disc.lookAt(0,0,0)
 scene.add(disc)
 return camera=>{
  sky.position.copy(camera.position)
  disc.position.copy(camera.position).addScaledVector(axis,115)
 }
}
