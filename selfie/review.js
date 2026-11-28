const choices = document.querySelector('.choices');
const scenes = new Map(Array.from(document.querySelectorAll('[data-concept]'), scene => [scene.dataset.concept, scene]));
const loading = document.querySelector('.loading');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

let selected = scenes.get('close-up');
let pointer = null;
let frame = null;

function clearMotion(scene) {
  scene.removeAttribute('data-tracing');
  scene.removeAttribute('data-opening');
  scene.style.removeProperty('--depth');
}

function renderMotion() {
  frame = null;
  if (reducedMotion.matches) {
    clearMotion(selected);
    return;
  }

  const bounds = selected.getBoundingClientRect();
  const travel = Math.max(0, scrollY);
  selected.style.setProperty('--depth', `${Math.min(56, travel * .36)}px`);

  if (pointer && finePointer.matches) {
    selected.style.setProperty('--pointer-x', `${pointer.x - bounds.left}px`);
    selected.style.setProperty('--pointer-y', `${pointer.y - bounds.top}px`);
    selected.setAttribute('data-tracing', '');
  } else {
    selected.removeAttribute('data-tracing');
  }
}

function queueMotion() {
  if (frame === null) frame = requestAnimationFrame(renderMotion);
}

function clearPointer() {
  pointer = null;
  queueMotion();
}

function selectConcept(concept) {
  const scene = scenes.get(concept) ?? scenes.get('close-up');
  if (scene !== selected) {
    clearMotion(selected);
    selected.hidden = true;
    selected = scene;
    selected.hidden = false;
  }

  choices.querySelector(`input[value="${selected.dataset.concept}"]`).checked = true;
  clearPointer();
}

choices.addEventListener('change', event => {
  const concept = event.target.value;
  if (!scenes.has(concept)) return;

  selectConcept(concept);
  history.replaceState(null, '', `#${concept}`);
});

for (const scene of scenes.values()) {
  scene.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;

    pointer = { x: event.clientX, y: event.clientY };
    queueMotion();
  }, { passive: true });

  scene.addEventListener('pointerleave', clearPointer);
  scene.addEventListener('animationend', () => scene.removeAttribute('data-opening'));
}

window.addEventListener('scroll', queueMotion, { passive: true });
window.addEventListener('resize', queueMotion, { passive: true });
window.addEventListener('hashchange', () => selectConcept(location.hash.slice(1)));
reducedMotion.addEventListener('change', clearPointer);
finePointer.addEventListener('change', clearPointer);

selectConcept(location.hash.slice(1));

const loadingStatus = setTimeout(() => { loading.hidden = false; }, 180);
selected.querySelector('img').decode()
  .then(() => {
    if (!reducedMotion.matches) selected.setAttribute('data-opening', '');
  })
  .catch(() => {})
  .finally(() => {
    clearTimeout(loadingStatus);
    loading.hidden = true;
  });
