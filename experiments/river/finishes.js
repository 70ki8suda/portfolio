import * as T from 'three'

// Sample in local space so wood grain and bark follow each instance.
export function weather(material, kind, stone) {
 material.customProgramCacheKey=()=>kind
 material.onBeforeCompile=s=>{
  s.uniforms.mineral={value:stone}
  s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   localPoint=position+instanceMatrix[3].xyz*.23;
  `)
  const grain={
   rock:`vec2 uv=vec2(localPoint.x+localPoint.y*.66,localPoint.z-localPoint.y*.48);
         vec3 tint=vec3(1.26,1.26,1.17);`,
   bark:`vec2 uv=vec2((localPoint.x+localPoint.z)*1.3,localPoint.y*.19);
         vec3 tint=vec3(1.68,1.83,1.76);`
  }[kind]
  s.fragmentShader='uniform sampler2D mineral; varying vec3 localPoint;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   ${grain}
   float fleck=texture2D(mineral,uv).r;
   diffuseColor.rgb*=tint*(.38+3.7*fleck);
  `)
 }
 material.roughness=.83
}

// Store joinery uses metre-scale UVs. Vertical wall panelling, horizontal
// shelves and end grain must follow the actual stock, even in a shared batch.
export function millwork(material,veneer){
 material.roughness=.58
 material.onBeforeCompile=s=>{
  s.uniforms.veneer={value:veneer}
  s.vertexShader='varying vec3 room; varying vec2 lumber;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 local=(instanceMatrix*vec4(position,0.)).xyz;
   room=instanceMatrix[3].xyz+local;
   vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   lumber=span.y>min(span.z,span.x)&&span.y>.32
     ?vec2(local.y,local.x+local.z):vec2(local.z,local.x+local.y);
   lumber+=fract(instanceMatrix[3].yz*vec2(.831,.257));
  `)
  s.fragmentShader='uniform sampler2D veneer; varying vec3 room; varying vec2 lumber;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float pore=texture2D(veneer,lumber).r-.449;
   float board=floor(lumber.y*5.);
   float tone=fract(52.982*fract(board*.06711));
   diffuseColor.rgb*=clamp(.86+.24*tone+6.5*pore,.43,1.46);
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor-1.55*pore,.39,.73);
  `).replace('#include <opaque_fragment>',`
   // Recesses behind the glazing are lit by the pendants along the counter.
   float row=mod(room.z+3.5,7.);
   float spot=1.-smoothstep(.03,.96,abs(mod(row,1.75)-.875));
   float bounce=(.63+.43*spot)*(.75+.25*smoothstep(.0,.91,room.y));
   outgoingLight*=mix(1.,bounce,smoothstep(7.93,8.42,room.x));
   #include <opaque_fragment>
  `)
 }
}

// Recessed display bays have side returns and a deep lintel above the shelves.
export function displayBay(map){
 const m=new T.MeshBasicMaterial({map})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float side=smoothstep(0.,.11,min(bayUV.x,1.-bayUV.x));
   float head=smoothstep(.0,.12,.915-bayUV.y);
   float spot=1.-smoothstep(.07,.56,abs(bayUV.x-.5));
   diffuseColor.rgb*=vec3(.93,.846,.74)*(.51+.36*side*head+.23*spot);
  `)
  // These panels sample three separate ranges of the same atlas.
  s.vertexShader='varying vec2 bayUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   bayUV=position.xy+.5;
  `)
  s.fragmentShader='varying vec2 bayUV;\n'+s.fragmentShader
 }
 return m
}

// Satin enamel on a single casting. Project the grain in metres across all
// branches, without a UV seam or a change of scale at the fork.
export function arcadeEnamel(grain){
 const coat=new T.MeshStandardMaterial({color:0xf6f6f2,roughness:.32,metalness:.39})
 coat.onBeforeCompile=s=>{
  s.uniforms.grain={value:grain}
  const varyings='varying vec3 pier,axisWeight; varying float shelter;\n'
  s.vertexShader=varyings+'attribute float occlusion;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   pier=position+instanceMatrix[3].xyz;
   axisWeight=normal*normal;
   shelter=occlusion;
  `)
  s.fragmentShader=varyings+'uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 uvw=pier*.73;
   float fleck=dot(axisWeight,vec3(texture2D(grain,uvw.yz).r,
     texture2D(grain,uvw.xz).r,texture2D(grain,uvw.xy).r));
   float tooth=clamp(fleck-.12,-.09,.17);
   float runoff=texture2D(grain,vec2(pier.x+pier.z*.6,pier.y*.13)).r;
   float base=1.-smoothstep(.16,.62+runoff,pier.y);
   diffuseColor.rgb*=.91+tooth*.84-base*vec3(.17,.18,.2)*(1.+runoff);
   float aa=max(fwidth(pier.y),.0001);
   float joint=(1.-smoothstep(.002,.005+aa*.5,abs(pier.y-.235)))*.01/(.01+aa);
   diffuseColor.rgb*=1.-.91*joint;
  `).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor+.87*tooth+.09*base,.21,.56);
  `).replace('#include <opaque_fragment>',`
   outgoingLight*=shelter*(1.-.32*base);
   #include <opaque_fragment>
  `)
 }
 return coat
}

// Semitransparent photovoltaic tiles have a finer grid than the supporting steel.
// Fade the grid before it can shimmer as the viewer moves.
export function photovoltaic(material){
 material.defines={USE_UV:''}
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec2 cell=vUv*vec2(5.,6.);
   vec2 aa=fwidth(cell);
   vec2 wires=1.-smoothstep(vec2(.005),.025+aa,abs(fract(cell)-.5));
   float line=max(wires.x,wires.y)*(1.-smoothstep(.04,.46,max(aa.x,aa.y)));
   diffuseColor.a+=.29*line;
   diffuseColor.rgb+=vec3(.83,.84,.85)*line;
  `)
 }
}

export function waterSurface(river,normalMap,sun){
 const m=river.material
 const direction=sun.position.clone().sub(sun.target.position).normalize()
 Object.assign(m.uniforms,{waves:{value:normalMap},seconds:{value:0},sunbeam:{value:direction}})
 m.vertexShader='varying vec3 worldPoint;\n'+m.vertexShader.replace('void main() {',`
  void main() {
   worldPoint=(modelMatrix*vec4(position,1.)).xyz;
 `)
 m.fragmentShader=`
  uniform sampler2D waves;
  uniform float seconds;
  uniform vec3 sunbeam;
  varying vec3 worldPoint;
 `+m.fragmentShader.replace('texture2DProj( tDiffuse, vUv )',
  'texture2D(tDiffuse,vUv.xy/vUv.w+ripple*vec2(.03,.14))')
  .replace('void main() {',`
   void main() {
    vec2 p=worldPoint.xz;
    vec2 a=texture2D(waves,p*vec2(.07,.13)+seconds*vec2(.013,-.021)).xy-.5;
    vec2 b=texture2D(waves,p.yx*vec2(.19,.048)+seconds*vec2(-.024,.013)).yx-.5;
    vec2 ripple=(a+b)*1.6;
  `)
  .replace('#include <tonemapping_fragment>',`
   vec3 viewDir=normalize(worldPoint-cameraPosition);
   float glare=pow(max(0.,dot(normalize(viewDir.xz),normalize(sunbeam.xz))),35.);
   // Keep the broken sun path near the reflected solar elevation.
   float slope=dot(ripple,normalize(sunbeam.xz));
   float lane=exp(-64.*pow(abs(viewDir.y+sunbeam.y+1.32*slope),2.));
   float spec=lane*smoothstep(.018,.071,abs(ripple.x-ripple.y));
   gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.046,.21,.215),.23);
   gl_FragColor.rgb+=vec3(1.,.73,.36)*glare*(.15+spec*8.5);
   gl_FragColor.a=.89;
   #include <tonemapping_fragment>
  `)
 m.transparent=true
}

// A shallow layer of humid air over the water. Use radial distance rather
// than camera Z to keep the exposure stable as the viewer pans.
export function estuaryLight(material,windows,sun){
 const toLight=sun.position.clone().sub(sun.target.position).normalize()
 material.customProgramCacheKey=()=>windows?'bank-glazing':'bank-stone'
 material.onBeforeCompile=s=>{
  s.uniforms.sunVector={value:toLight}
  s.vertexShader='varying vec3 panel; varying vec2 moduleUV;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   panel=instanceMatrix[3].xyz;
   moduleUV=uv;
  `)
  s.fragmentShader='varying vec3 panel; varying vec2 moduleUV; uniform vec3 sunVector;\n'+s.fragmentShader
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 sunlight=mat3(viewMatrix)*sunVector;
   float backlight=pow(max(0.,dot(-eye,sunlight)),7.);
   float depth=length(vViewPosition);
   float distanceMix=smoothstep(21.,90.,depth);
   float rim=pow(clamp(1.-abs(dot(eye,normal)),0.,1.),3.);
   ${windows?`
    // Recessed, one-storey window bays. A few blinds catch the morning light.
    vec2 bay=moduleUV*vec2(7.,1.);
    float id=floor(bay.x);
    float blind=fract(sin(dot(panel,vec3(3.15,.7,1.9))+id*51.21)*765.71);
    float y=moduleUV.y;
    float aperture=smoothstep(.04,.12,y)*(1.-smoothstep(.76,.98,y));
    float pane=smoothstep(.005,.026+min(.12,fwidth(bay.x)),.5-abs(fract(bay.x)-.5));
    vec3 up=viewMatrix[1].xyz;
    vec2 sight=vec2(dot(eye,cross(up,normal)),dot(eye,up))/max(.05,dot(eye,normal));
    vec2 rear=vec2(fract(bay.x),y)-sight*.54;
    float reveal=smoothstep(.38,.52,max(abs(rear.x-.5),abs(rear.y-.5)));
    vec3 sky=vec3(.32,.49,.63)*(.18+.18*blind+.48*rim);
    vec3 room=blind>.81?vec3(.64,.35,.16):vec3(.055,.087,.092);
    room+=vec3(.065,.065,.047)*reveal;
    float curtain=smoothstep(.38+.49*blind,.45+.49*blind,y);
    vec3 inside=mix(room,vec3(.23,.19,.13),curtain*.49);
    outgoingLight=outgoingLight*.2+aperture*pane*mix(inside,sky,.19+rim*.68)*.79;
   `:''}
   outgoingLight+=vec3(.51,.34,.16)*rim*backlight*.42;
   outgoingLight=mix(outgoingLight,vec3(.46,.58,.69),distanceMix*.043);
   outgoingLight+=backlight*vec3(.032,.021,.009)*distanceMix;
   #include <opaque_fragment>
  `)
 }
}
