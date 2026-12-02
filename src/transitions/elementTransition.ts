/**
 * One VFX-JS transition on a single element, for effects outside page navigation (the gallery enlargement).
 * Uses the same library and preset as the page transitions. The renderer lives inside `wrapper`, so it also
 * works in a modal dialog, which sits above any canvas elsewhere in the page.
 *
 * Resolves true when the shader ran to its end. Any failure, a missing WebGL, reduced motion or `signal`
 * resolves false at once; the caller then just shows the final state, which never depends on the effect.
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

export async function playElementTransition(element: HTMLElement, change: () => void, { wrapper, duration, signal, canvasAttribute }: ElementTransitionOptions): Promise<boolean> {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  let modules;
  try { modules = await loadVfx(); } catch { return false; }
  if (signal.aborted || !element.isConnected) return false;
  const [core, presets] = modules;
  const vfx = core.VFX.init({ wrapper, autoplay: true, scrollPadding: false, pixelRatio: Math.min(window.devicePixelRatio || 1, 2) });
  if (!vfx) return false;
  vfx.canvas.setAttribute('aria-hidden', 'true');
  if (canvasAttribute) vfx.canvas.setAttribute(canvasAttribute, '');
  let lost = false;
  const stop = () => { lost = true; try { vfx.destroy(); } catch { /* already gone */ } };
  vfx.canvas.addEventListener('webglcontextlost', stop, { once: true });
  signal.addEventListener('abort', stop, { once: true });
  try {
    const handle = vfx.addTransition(element, { transition: presets.DistortFade, duration });
    await handle.run(change);
    return !lost && !signal.aborted;
  } catch {
    return false;
  } finally {
    signal.removeEventListener('abort', stop);
    if (!lost) stop();
  }
}
