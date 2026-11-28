const choices = document.querySelector('.choices');
const hero = document.querySelector('.hero');
const portrait = hero.querySelector('img');
const loading = document.querySelector('.loading');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const concepts = new Set(['brown', 'green', 'blue']);
const previousLinks = new Map([
  ['close-up', 'brown'],
  ['cutout', 'green'],
  ['diptych', 'blue']
]);

let pointer = null;
let frame = null;

function selectConcept(value) {
  const concept = previousLinks.get(value) ?? value;
  const selected = concepts.has(concept) ? concept : 'brown';
  hero.dataset.concept = selected;
  choices.querySelector('input[value="' + selected + '"]').checked = true;
  clearPointer();
}

function renderMotion() {
  frame = null;
  if (reducedMotion.matches) {
    hero.removeAttribute('data-tracing');
    hero.removeAttribute('data-opening');
    hero.style.removeProperty('--depth');
    return;
  }

  const travel = Math.max(0, scrollY);
  hero.style.setProperty('--depth', Math.min(48, travel * .35) + 'px');

  if (pointer && finePointer.matches) {
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--pointer-x', (pointer.x - bounds.left) + 'px');
    hero.style.setProperty('--pointer-y', (pointer.y - bounds.top) + 'px');
    hero.setAttribute('data-tracing', '');
  } else {
    hero.removeAttribute('data-tracing');
  }
}

function queueMotion() {
  if (frame === null) frame = requestAnimationFrame(renderMotion);
}

function clearPointer() {
  pointer = null;
  queueMotion();
}

choices.addEventListener('change', event => {
  const concept = event.target.value;
  if (!concepts.has(concept)) return;

  selectConcept(concept);
  history.replaceState(null, '', '#' + concept);
});

hero.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || reducedMotion.matches || !finePointer.matches) return;

  pointer = { x: event.clientX, y: event.clientY };
  queueMotion();
}, { passive: true });

hero.addEventListener('pointerleave', clearPointer);
hero.addEventListener('animationend', () => hero.removeAttribute('data-opening'));
window.addEventListener('scroll', queueMotion, { passive: true });
window.addEventListener('resize', queueMotion, { passive: true });
window.addEventListener('hashchange', () => selectConcept(location.hash.slice(1)));
reducedMotion.addEventListener('change', clearPointer);
finePointer.addEventListener('change', clearPointer);

selectConcept(location.hash.slice(1));
choices.hidden = false;

const loadingStatus = setTimeout(() => { loading.hidden = false; }, 180);
portrait.decode()
  .then(() => {
    if (!reducedMotion.matches) hero.setAttribute('data-opening', '');
  })
  .catch(() => {})
  .finally(() => {
    clearTimeout(loadingStatus);
    loading.hidden = true;
  });
