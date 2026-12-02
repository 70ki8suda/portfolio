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
 * A soft band of light crossing the picture once. `amount` starts and ends at 0, where the output is exactly the
 * texture: handing the picture to WebGL and back shows no change at either end.
 */
const SETTLE_SHADER = `
precision highp float;
uniform vec2 resolution;
uniform vec2 offset;
uniform sampler2D src;
uniform float amount;
uniform float progress;
out vec4 outColor;
void main() {
  vec2 uv = (gl_FragCoord.xy - offset) / resolution;
  vec4 c = texture(src, uv);
  float along = uv.x * 0.8 + (1.0 - uv.y) * 0.45;
  float band = exp(-pow((along - mix(-0.35, 1.6, progress)) / 0.2, 2.0));
  outColor = vec4(c.rgb + band * amount * 0.2 * vec3(1.0, 0.97, 0.88) * c.a, c.a);
}`;

/**
 * VFX-JS draws `image` itself (no page capture) with a light passing over it once, then hands it back. For a picture
 * that has just arrived where it rests. Resolves when the image is plain HTML again; `signal` ends it at once.
 */
export async function playSettle(image: HTMLImageElement, { wrapper, duration, signal, canvasAttribute }: ElementTransitionOptions): Promise<boolean> {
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
      shader: SETTLE_SHADER,
      uniforms: { amount: () => Math.sin(Math.PI * progress()), progress },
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
