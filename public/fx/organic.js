// One-shot WebGL effects shared by the home gallery and the two card pages.
// Each call owns a context only while it plays and gives it back when it ends, is cancelled or fails.
// A caller always gets a boolean: false means "nothing was drawn, show the plain version".
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
const NOISE = 'precision mediump float;varying vec2 v;uniform float t;uniform float aspect;'
  + 'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
  + 'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}'
  + 'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p*=2.02;a*=.5;}return s;}';
// The picture appears from a point behind a wandering edge that bends the image slightly and carries a thin light.
const REVEAL = NOISE + 'uniform sampler2D tex;uniform vec2 o;void main(){'
  + 'vec2 d=(v-o)*vec2(aspect,1.);float dist=length(d);float nz=fbm(v*vec2(aspect,1.)*3.5+t*.6);'
  + 'float edge=t*3.1-.2-(dist+(nz-.5)*.38);float a=smoothstep(0.,.12,edge);'
  + 'float rim=smoothstep(0.,.05,edge)*(1.-smoothstep(.05,.24,edge));vec2 dir=dist>0.?d/dist:vec2(0.);'
  + 'vec3 c=texture2D(tex,clamp(v-dir*rim*.02/vec2(aspect,1.),0.,1.)).rgb+rim*vec3(.5,.74,.7)*.55;gl_FragColor=vec4(c*a,a);}';
// A band of water-like light crosses a transparent surface once.
const SWEEP = NOISE + 'uniform vec3 tint;void main(){'
  + 'float along=v.x*.75+v.y*.6;float nz=fbm(v*vec2(aspect,1.)*4.+t);float c=mix(-.35,1.7,t);'
  + 'float band=exp(-pow((along-c+(nz-.5)*.22)/.12,2.));float caustic=pow(fbm(v*vec2(aspect,1.)*9.+vec2(t*1.5,-t)),2.)*1.7;'
  + 'float a=band*(.24+caustic*.36)*sin(3.14159*t);gl_FragColor=vec4(tint*a,a);}';

export const motionAllowed = () => !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function play(canvas, fragment, duration, signal, setup) {
  return new Promise(resolve => {
    let gl = null, frame = 0, timer = 0, done = false;
    // Everything created on the context, deleted by hand on the way out: the lose-context extension is optional.
    const owned = [];
    const keep = (kind, object) => { owned.push([kind, object]); return object; };
    const finish = played => {
      if (done) return; done = true; cancelAnimationFrame(frame); clearTimeout(timer);
      signal?.removeEventListener('abort', abort); canvas.removeEventListener('webglcontextlost', abort);
      window.removeEventListener('pagehide', abort); document.removeEventListener('visibilitychange', hidden);
      if (gl) try {
        for (const [kind, object] of owned.reverse()) gl['delete' + kind](object);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch { /* the context is already gone */ }
      resolve(played);
    };
    const abort = () => finish(false), hidden = () => { if (document.hidden) finish(false); };
    if (signal?.aborted || !motionAllowed()) return finish(false);
    try {
      const box = canvas.getBoundingClientRect(), scale = Math.min(window.devicePixelRatio || 1, 2, 1600 / Math.max(1, box.width));
      canvas.width = Math.max(1, Math.round(box.width * scale)); canvas.height = Math.max(1, Math.round(box.height * scale));
      gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
      if (!gl) return finish(false);
      const shader = (type, source) => { const s = keep('Shader', gl.createShader(type)); gl.shaderSource(s, source); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error('shader'); return s; };
      const program = keep('Program', gl.createProgram()); gl.attachShader(program, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(program, shader(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('link');
      gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, keep('Buffer', gl.createBuffer())); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform1f(gl.getUniformLocation(program, 'aspect'), canvas.width / canvas.height);
      setup(gl, program, keep);
      const time = gl.getUniformLocation(program, 't'), start = performance.now();
      signal?.addEventListener('abort', abort); canvas.addEventListener('webglcontextlost', abort);
      // Frames stop in a hidden tab and on the way out of the page; neither may leave a context behind.
      window.addEventListener('pagehide', abort); document.addEventListener('visibilitychange', hidden);
      timer = setTimeout(abort, duration * 3 + 1500);
      if (document.hidden) return finish(false);
      const draw = now => {
        if (done) return;
        // A reduced-motion preference switched on mid-way ends the effect at once.
        if (!motionAllowed() || !canvas.isConnected) return finish(false);
        const linear = Math.min(1, (now - start) / duration);
        gl.uniform1f(time, 1 - Math.pow(1 - linear, 2.2)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (linear >= 1) return finish(true);
        frame = requestAnimationFrame(draw);
      };
      frame = requestAnimationFrame(draw);
    } catch { finish(false); }
  });
}

/** Draws `image` (a loaded, same-origin <img>) into `canvas`, appearing outward from `origin` ([0..1, 0..1] from the top left). */
export function reveal(canvas, image, { origin = [0.5, 0.5], duration = 700, signal } = {}) {
  if (!image.complete || !image.naturalWidth) return Promise.resolve(false);
  return play(canvas, REVEAL, duration, signal, (gl, program, keep) => {
    gl.bindTexture(gl.TEXTURE_2D, keep('Texture', gl.createTexture()));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    gl.uniform1i(gl.getUniformLocation(program, 'tex'), 0); gl.uniform2f(gl.getUniformLocation(program, 'o'), origin[0], origin[1]);
  });
}

/** One pass of light over a transparent `canvas` laid on top of something. */
export function sweep(canvas, { tint = [1, 0.93, 0.74], duration = 900, signal } = {}) {
  return play(canvas, SWEEP, duration, signal, (gl, program) => gl.uniform3f(gl.getUniformLocation(program, 'tint'), tint[0], tint[1], tint[2]));
}
