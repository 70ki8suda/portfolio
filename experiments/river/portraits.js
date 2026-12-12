import * as T from 'three'
import {textures} from './assets.js'

// Orthographic portraits of the existing CC0 residents. The atlas was
// detailed with Nano Banana. Entries follow the 4 x 3 layout, with placement
// in a 200-unit square per tile: centre, radii, registration offset.
const portraits=[
 ['chinese-man-in-casual-clothes',[100,80,23,30,0,0]],
 ['woman-in-casual-clothes',[100,79,21,30,0,0]],
 ['baker-character',[78,134,24,22,-1,0]],
 ['barista-character',[100,84,25,32,-1,0]],
 ['couple-holding-hands',[43,83,24,32,1,1],[156,86,21,31,0,0]],
 ['elderly-couple',[39,86,28,32,0,0],[162,86,28,32,0,0]],
 ['man-reading-a-book',[99,86,23,31,0,0]],
 ['man-sitting-on-chair',[100,87,27,34,0,0]],
 ['man-texting-on-phone',[100,85,23,28,0,0]],
 ['old-man-sitting-on-bench',[100,116,42,45,0,0]],
 ['woman-drinking-coffee',[100,79,23,23,0,0]],
 ['woman-reading-a-book',[100,83,22,29,0,1]]
]
const atlas=textures.load(new URL('./portraits.webp',import.meta.url).href)
atlas.colorSpace=T.SRGBColorSpace
atlas.anisotropy=4
const pairAtlas=textures.load(new URL('./pair.webp',import.meta.url).href)
pairAtlas.colorSpace=T.SRGBColorSpace
pairAtlas.anisotropy=4

// Project onto the rest mesh, not the moving world or the camera.
// Taper the extra detail over the temples and never project through the skull.
export function portrait(mesh,url){
 const tile=portraits.findIndex(([name])=>url.pathname.includes(name))
 if(tile===-1)return
 const joined=portraits[tile][0]==='couple-holding-hands'
 const [,first,second]=portraits[tile]
 const {position,normal}=mesh.geometry.attributes
 const detail=new Float32Array(position.count*3)
 const fade=T.MathUtils.smoothstep
 for(let i=0;i<position.count;i++){
  const x=100+position.getX(i)*200/.88,y=100+(.75-position.getY(i))*200/.88
  const [cx,cy,rx,ry,dx,dy]=second&&x>100?second:first
  const r=Math.hypot((x-cx)/rx,(y-cy)/ry)
  detail[i*3+2]=(1-fade(r,.71,1.05))*fade(normal.getZ(i),-.04,.46)
  if(joined){
   // A dedicated 640 px square per head, registered before the pair is separated.
   const right=x>100
   detail[i*3]=((right?1:0)+.5+(position.getX(i)-(right?.25:-.25))/.392)*.5
   detail[i*3+1]=.5+(position.getY(i)-(right?.817:.824))/.392
   detail[i*3+2]*=fade(position.getZ(i),.01,.075)
  }else{
   detail[i*3]=(tile%4+(x+dx)/200)/4
   detail[i*3+1]=1-(Math.floor(tile/4)+(y+dy)/200)/3
  }
 }
 mesh.geometry.setAttribute('portraitUv',new T.BufferAttribute(detail,3))
 const m=mesh.material,animate=m.onBeforeCompile
 // A softer shoulder keeps white hair and pale cloth legible in direct sun.
 const sunlit=Boolean(second),silver=portraits[tile][0]==='elderly-couple'
 const key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-portrait'+sunlit+silver
 m.onBeforeCompile=function(s,renderer){
  animate.call(this,s,renderer)
  s.uniforms.portraits={value:joined?pairAtlas:atlas}
  s.vertexShader='attribute vec3 portraitUv; varying vec3 faceDetail;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   faceDetail=portraitUv;
  `)
  if(joined)s.fragmentShader='uniform float elapsed;\n'+s.fragmentShader
  s.fragmentShader='uniform sampler2D portraits; varying vec3 faceDetail;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 features=texture2D(portraits,faceDetail.xy).rgb;
   ${sunlit?`
   // Recover local contrast only when the face is large on screen.
   vec3 broad=textureLod(portraits,faceDetail.xy,1.6).rgb;
   float closeUp=1.-smoothstep(.32,1.,length(fwidth(faceDetail.xy)*vec2(textureSize(portraits,0))));
   features+=clamp(features-broad,-.12,.12)*(.54*closeUp);
   features=max(features,vec3(.0));
   `:''}
   ${joined?`
   vec2 faceUv=.5+(rest.xy-vec2(0.,.354))/1.39;
   vec2 local=faceUv*1024.;
   bool woman=rest.x>0.;
   vec2 pupil=woman?vec2(759.,855.):vec2(267.,867.);
   vec2 eye=vec2(abs(local.x-pupil.x)-27.5,local.y-pupil.y);
   float lid=1.-smoothstep(.67,1.,length(eye/vec2(16.,10.)));
   float cycle=mod(elapsed+(woman?1.2:.0),woman?4.63:5.37);
   float blink=1.-smoothstep(.019,.108,abs(cycle-2.03));
   vec3 natural=texture2D(fabric,faceUv+vec2(.0,.011*lid*blink)).rgb;
   natural*=1.-.37*lid*blink*(1.-smoothstep(.6,2.,abs(eye.y+1.)));
   float mouth=1.-smoothstep(.013,.046,abs(rest.y-.755));
   features=mix(features,natural,.81+.19*mouth);
   `:''}
   diffuseColor.rgb=mix(diffuseColor.rgb,features*diffuse,faceDetail.z*.96);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance=mix(totalEmissiveRadiance,features*.17,faceDetail.z);
  `)
  if(silver)s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   // White hair at the sides of the head, outside the portrait blend.
   float hair=smoothstep(.52,.78,diffuseColor.b)*(1.-faceDetail.z);
   float crown=smoothstep(.405,.465,faceDetail.y);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.58,.64,.72),hair*crown);
  `)
  if(sunlit)s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
   outgoingLight*=.9/(1.+.39*peak);
   #include <opaque_fragment>
  `)
 }
}
