/**
 * VFX-JS on a single element, for effects outside page navigation (the gallery enlargement), loaded through the
 * same module as the page transitions. The renderer lives inside `wrapper`, so it also works in a modal dialog,
 * which sits above any canvas elsewhere in the page.
 *
 * Resolves true when the shader ran to its end. Any failure, a missing WebGL, reduced motion or `signal`
 * resolves false at once; the element itself is plain HTML again either way, and never depends on the effect.
 */
import { loadVfx } from './pageTransition';

export interface ElementTransitionOptions {
  /** Positioned box (`position` other than static, `overflow: hidden`) that holds the WebGL canvas. */
  wrapper: HTMLElement;
  /** Seconds. */
  duration: number;
  signal: AbortSignal;
  /** Marks the canvas, for tests and styles. */
  canvasAttribute?: string;
}

/**
 * A short digital glitch, as if the picture were still decoding: horizontal bands jump sideways (some coarsely
 * pixelated) and the colour channels split, in steps of about 26ms, after VFX-JS's `rgbGlitch` / `glitch` presets.
 * Unlike them it is not a loop: `amount` falls from 1 to 0, and at 0 every sample is the original pixel, so the
 * picture ends exactly as itself. No brightening, so no flash.
 */
const GLITCH_SHADER = `
precision highp float;
uniform vec2 resolution;
uniform vec2 offset;
uniform sampler2D src;
uniform float amount;
uniform float frame;
out vec4 outColor;
float rnd(vec2 s) { return fract(sin(dot(s, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 at(vec2 uv) { return texture(src, clamp(uv, vec2(0.0), vec2(1.0))); }
void main() {
  vec2 uv = (gl_FragCoord.xy - offset) / resolution;
  float a = amount;
  float fine = floor(uv.y * 26.0), coarse = floor(uv.y * 7.0);
  float shift = 0.0;
  bool hit = false;
  if (rnd(vec2(fine, frame)) > 1.0 - 0.28 * a) { shift += (rnd(vec2(fine, frame + 7.1)) - 0.5) * 0.12 * a; hit = rnd(vec2(fine, frame + 1.9)) > 0.5; }
  if (rnd(vec2(coarse, frame + 3.3)) > 1.0 - 0.2 * a) shift += (rnd(vec2(coarse, frame + 9.7)) - 0.5) * 0.05 * a;
  vec2 p = vec2(uv.x + shift, uv.y);
  // Some displaced fine bands also lose detail, like blocks that have not arrived yet.
  if (hit) { vec2 cells = resolution / mix(1.0, 12.0, a); p = (floor(p * cells) + 0.5) / cells; }
  float split = (0.003 + 0.01 * rnd(vec2(frame, 2.0))) * a;
  vec4 g = at(p);
  outColor = vec4(at(p + vec2(split, 0.0)).r, g.g, at(p - vec2(split, 0.0)).b, g.a);
}`;

/** Plays the glitch once over a decoded image that has arrived in the dialog. */
export async function playGlitch(image: HTMLImageElement, { wrapper, duration, signal, canvasAttribute }: ElementTransitionOptions): Promise<boolean> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  let modules;
  try { modules = await loadVfx(); } catch { return false; }
  if (signal.aborted || !image.isConnected) return false;
  const vfx = modules[0].VFX.init({ wrapper, autoplay: true, scrollPadding: false, pixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
  if (!vfx) return false;
  vfx.canvas.setAttribute('aria-hidden', 'true');
  if (canvasAttribute) vfx.canvas.setAttribute(canvasAttribute, '');
  let started = 0;
  const progress = () => (started ? Math.min(1, (performance.now() - started) / (duration * 1000)) : 0);
  let finished = false;
  const done = new Promise<void>(resolve => {
    const end = () => { if (!finished) { finished = true; resolve(); } };
    signal.addEventListener('abort', end, { once: true });
    vfx.canvas.addEventListener('webglcontextlost', end, { once: true });
    const tick = () => { if (finished) return; if (progress() >= 1) end(); else requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  try {
    await vfx.add(image, {
      shader: GLITCH_SHADER,
      // Strongest at the first frame, gone by the end; the pattern changes about every 26ms.
      uniforms: { amount: () => Math.pow(1 - progress(), 2.2), frame: () => Math.floor(progress() * duration * 38) },
    });
    started = performance.now();
    await done;
    return !signal.aborted;
  } catch {
    return false;
  } finally {
    try { vfx.remove(image); } catch { /* already gone */ }
    try { vfx.destroy(); } catch { /* already gone */ }
  }
}
