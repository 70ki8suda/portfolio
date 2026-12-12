import * as T from 'three'

// The fleet picks up the same filtered arcade reflection as the river furniture.
// Vertex colour separates the pale, satin ceramic from the polished inlays.
export function porcelain(color){
 const material=new T.MeshPhysicalMaterial({
  color:color ?? 0xffffff,vertexColors:color===undefined,roughness:.19,metalness:.59,clearcoat:.68,clearcoatRoughness:.13,
  iridescence:.32,iridescenceIOR:1.38,iridescenceThicknessRange:[370,370]
 })
 material.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   float pearl=smoothstep(.18,.64,diffuseColor.r);
   roughnessFactor=mix(.14,roughnessFactor,pearl);
   float edge=1.-saturate(dot(normalize(vNormal),normalize(vViewPosition)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.64,.86,1.11),pearl*edge*edge);
  `).replace('#include <emissivemap_fragment>',`
   #include <emissivemap_fragment>
   totalEmissiveRadiance+=diffuseColor.rgb*vec3(.072,.08,.09);
  `)
 }
 return material
}
