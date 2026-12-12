// Local Mint meshes are centred and quantised to [-1,1] along the longest
// axis. Pivot the heads separately on paired meshes. Feet, seats and books
// stay in place. The export remains in the original rest pose.
export function gesture(child,name,time,phase){
 const dog=name.startsWith('shiba')
 const seated=name.includes('sitting')
 const pair=name.includes('couple')
 const joined=name.startsWith('couple-holding')
 const elderly=name.startsWith('elderly-couple')
 const reading=/reading|texting/.test(name)
 const service=/barista|baker/.test(name)
 const m=child.material
 m.customProgramCacheKey=()=>[dog,seated,pair,elderly,joined,reading,service].join(',')
 m.onBeforeCompile=s=>{
  s.uniforms.elapsed=time
  s.uniforms.beat={value:phase}
  s.vertexShader=`
   uniform float elapsed,beat;
   mat2 swivel(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  `+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float t=elapsed+beat;
   ${dog?`
    float tail=smoothstep(.04,.36,position.y)*(1.-smoothstep(-.79,-.48,position.z));
    float wag=.31*sin(t*11.)*smoothstep(-.65,.63,sin(t*1.18))*tail;
    vec2 root=vec2(0.,-.65);
    transformed.xz=root+swivel(wag)*(transformed.xz-root);
    float head=smoothstep(.14,.52,position.z)*smoothstep(.02,.33,position.y);
    float turn=.47*head*smoothstep(.18,.94,sin(t*1.26));
    vec2 neck=vec2(0.,.47);
    transformed.xz=neck+swivel(turn)*(transformed.xz-neck);
    transformed.y+=head*.023*sin(t*2.47);
   `:`
    float side=${pair?'sign(position.x)':'0.'};
    t+=2.3*side;
    float chest=smoothstep(${seated?'-.23,.32':'-.08,.41'},position.y);
    ${joined?`
    // Let the two shoulders move independently, but pin the clasp.
    float freeArm=max(smoothstep(.12,.54,position.y),smoothstep(.136,.21,abs(position.x)));
    chest*=freeArm;
    `:''}
    transformed.y+=.005*chest*sin(t*1.49);
    transformed.z+=.009*chest*cos(t*1.49);
    // Shift a shoulder first. Keep hands together on a book or phone.
    float shift=smoothstep(-.42,.58,sin(t*.83+.31*sin(t*2.4)));
    float weight=smoothstep(${seated?'-.08,.49':'-.79,.19'},position.y);
    ${joined?'weight*=freeArm;':''}
    float reach=smoothstep(.18,.93,cos(t*1.42));
    float twist=(shift-.5)*${pair?'.40':service?'.49':'.245'};
    vec2 centre=vec2(side*${elderly?'.27':joined?'.337':'.25'},0.);
    transformed.xz=centre+swivel(twist*weight)*(transformed.xz-centre);
    float sway=weight*(shift-.5)*${seated?'.056':'.095'};
    transformed.x+=sway;
    float lean=weight*reach*${service?'.17':seated?'.14':'.059'};
    transformed.yz=swivel(lean)*transformed.yz;
    ${pair?`
    // Finish blending below both chins. The entire face turns as one
    // rigid surface around a neck that follows the moving shoulders.
    float head=smoothstep(.545,.666,position.y);
    vec2 joint=swivel(lean)*vec2(.66+.005*sin(t*1.49),.009*cos(t*1.49));
    float neckHeight=joint.x;
    vec2 pivot=vec2(centre.x+sway,joint.y);
    `:`
    float neckHeight=${seated?'.59':'.711'};
    float head=smoothstep(neckHeight-.048,neckHeight+.09,position.y);
    vec2 pivot=vec2(0.,${seated?'-.24':'0.'});
    `}
    float glance=sin(t*.62)*smoothstep(-.42,.73,cos(t*1.04));
    float lookUp=smoothstep(.55,.96,sin(t*.81));
    float angle=head*(.056*sin(t*1.72)+${pair?'.16':reading?'.38*lookUp':'.53'}*glance);
    ${pair?'angle+=head*side*.43*lookUp;':''}
    transformed.xz=pivot+swivel(angle)*(transformed.xz-pivot);
    vec2 neck=vec2(neckHeight,pivot.y);
    float nod=.058*sin(t*1.23)+${reading?'-.295':'.074'}*lookUp;
    transformed.yz=neck+swivel(head*nod)*(transformed.yz-neck);
    ${pair?`
    vec3 turned=normal;
    turned.xz=swivel(twist*weight)*turned.xz;
    turned.yz=swivel(lean)*turned.yz;
    turned.xz=swivel(angle)*turned.xz;
    turned.yz=swivel(head*nod)*turned.yz;
    vNormal=normalize(normalMatrix*turned);
    `:''}
   `}
  `)
 }
}
