const poster = document.querySelector('.poster');
const portrait = poster.querySelector('img');
const portraitStatus = poster.querySelector('.portrait__status');
const reveal = poster.querySelector('.poster__reveal');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

let pointerPosition = null;
let frame = null;

function renderMotion() {
  frame = null;

  if (reducedMotion.matches) {
    poster.style.removeProperty('--scroll-offset');
    poster.removeAttribute('data-tracing');
    poster.removeAttribute('data-opening');
    return;
  }

  const bounds = poster.getBoundingClientRect();
  const offset = Math.min(60, Math.max(0, -bounds.top * .38));
  poster.style.setProperty('--scroll-offset', `${offset}px`);

  if (pointerPosition && finePointer.matches) {
    poster.style.setProperty('--light-x', `${pointerPosition.x - bounds.left}px`);
    poster.style.setProperty('--light-y', `${pointerPosition.y - bounds.top}px`);
    poster.setAttribute('data-tracing', '');
  } else {
    poster.removeAttribute('data-tracing');
  }
}

function queueMotion() {
  if (frame === null) frame = requestAnimationFrame(renderMotion);
}

function clearPointer() {
  pointerPosition = null;
  queueMotion();
}

poster.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || !finePointer.matches || reducedMotion.matches) return;

  pointerPosition = { x: event.clientX, y: event.clientY };
  queueMotion();
}, { passive: true });

poster.addEventListener('pointerleave', clearPointer);
window.addEventListener('scroll', queueMotion, { passive: true });
window.addEventListener('resize', queueMotion, { passive: true });
reducedMotion.addEventListener('change', clearPointer);
finePointer.addEventListener('change', clearPointer);

const loadingStatus = setTimeout(() => { portraitStatus.hidden = false; }, 180);
portrait.decode()
  .then(() => {
    if (!reducedMotion.matches) poster.setAttribute('data-opening', '');
  })
  .catch(() => {})
  .finally(() => {
    clearTimeout(loadingStatus);
    portraitStatus.hidden = true;
  });

reveal.addEventListener('animationend', () => poster.removeAttribute('data-opening'), { once: true });

queueMotion();
