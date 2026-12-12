import * as T from 'three'

// The fleet picks up the same filtered arcade reflection as the river furniture.
// Vertex colour separates the pale, satin ceramic from the polished inlays.
export function porcelain(color){
 const material=new T.MeshPhysicalMaterial({
  color:color ?? 0xffffff,vertexColors:color===undefined,roughness:.19,metalness:.59,clearcoat:.68,clearcoatRoughness:.13,
  iridescence:.32,iridescenceIOR:1.38,iridescenceThicknessRange:[370,370]
 })
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 enamelPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   enamelPoint=position;
  `)
  s.fragmentShader='varying vec3 enamelPoint;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float pearl=smoothstep(.18,.64,diffuseColor.r);
   // Fine satin stipple in object space, fading before it aliases.
   vec3 grain=fract(floor(enamelPoint*310.)*vec3(.1031,.103,.0973));
   grain+=dot(grain,grain.yzx+33.33);
   float stipple=(fract((grain.x+grain.y)*grain.z)-.5)*
     (1.-smoothstep(.0015,.005,length(fwidth(enamelPoint))));
   roughnessFactor=mix(.14,roughnessFactor+.058+.144*stipple,pearl);
   diffuseColor.rgb*=1.-pearl*(.102+.096*stipple);
   float edge=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.86,1.11),pearl*edge*edge);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.072,.08,.09);
  `)
 }
 return material
}
