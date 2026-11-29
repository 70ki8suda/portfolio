// Decoration for /life-cards/ and /dream-cards/. The pages' own scripts stay in charge of what a card shows;
// this file only watches them. Nothing here is needed to read or operate the cards.
import { motionAllowed, sweep } from './organic.js';

const front = document.getElementById('card-front'), detail = document.getElementById('card-detail');
const hovering = window.matchMedia('(hover: hover) and (pointer: fine)');

// --- Hover: a small tilt and a moving light, for a mouse only. Touch never depends on it. ---
let lit = null;
const rest = () => { if (!lit) return; for (const name of ['--tilt-x', '--tilt-y', '--glow-x', '--glow-y', '--glow']) lit.style.removeProperty(name); lit = null; };
document.addEventListener('pointermove', event => {
  const card = event.pointerType === 'mouse' && hovering.matches && motionAllowed() ? event.target.closest?.('.tarot') : null;
  if (card !== lit) rest();
  if (!card) return;
  lit = card;
  const box = card.getBoundingClientRect(), x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
  card.style.setProperty('--tilt-y', `${((x - 0.5) * 9).toFixed(2)}deg`); card.style.setProperty('--tilt-x', `${((0.5 - y) * 7).toFixed(2)}deg`);
  card.style.setProperty('--glow-x', `${(x * 100).toFixed(1)}%`); card.style.setProperty('--glow-y', `${(y * 100).toFixed(1)}%`); card.style.setProperty('--glow', '1');
}, { passive: true });
document.addEventListener('pointerout', event => { if (!event.relatedTarget) rest(); });
window.addEventListener('blur', rest);

// --- Opening a card: depth, then one pass of light. The page replaces #card-front's content; that is the signal. ---
let morphing = false, light = null;
const opened = () => {
  light?.abort(); light = null;
  const card = front.querySelector('.tarot');
  if (!card || !motionAllowed()) return;
  if (!morphing) { card.classList.add('is-opening'); card.addEventListener('animationend', () => card.classList.remove('is-opening'), { once: true }); }
  if (detail) { detail.classList.remove('is-opening'); void detail.offsetWidth; detail.classList.add('is-opening'); detail.addEventListener('animationend', () => detail.classList.remove('is-opening'), { once: true }); }
  const canvas = document.createElement('canvas'), control = new AbortController();
  canvas.className = 'fx-sweep'; canvas.setAttribute('aria-hidden', 'true'); card.append(canvas); light = control;
  // Played, refused or cancelled, the canvas goes away; the card underneath never depended on it.
  void sweep(canvas, { signal: control.signal, duration: 900 }).catch(() => false).then(() => { canvas.remove(); if (light === control) light = null; });
};
if (front) new MutationObserver(opened).observe(front, { childList: true });

// --- Choosing from the list: the small card becomes the large one, where the browser can do that. ---
let passing = false;
document.addEventListener('click', event => {
  const mini = event.target.closest?.('.mini');
  if (!mini || passing || !front || typeof document.startViewTransition !== 'function' || !motionAllowed()) return;
  const small = mini.querySelector('.tarot'), name = front.dataset.deck;
  if (!small || !name) return;
  event.preventDefault(); event.stopPropagation();
  const choose = () => { small.style.viewTransitionName = ''; passing = true; try { mini.click(); } finally { passing = false; } };
  try {
    small.style.viewTransitionName = name; morphing = true;
    document.startViewTransition(choose).finished.catch(() => undefined).then(() => { morphing = false; });
  } catch { small.style.viewTransitionName = ''; morphing = false; choose(); }
}, true);
