const root = document.documentElement;
const edition = document.querySelector('#edition');
const hero = document.querySelector('.hero');
const scene = document.querySelector('.scene');
const portrait = document.querySelector('.portrait');
const header = document.querySelector('.header');
const motion = document.querySelector('#motion');
const motionState = document.querySelector('#motion-state');
const intro = document.querySelector('.intro');
const introSkip = intro.querySelector('.intro-skip');
const replay = document.querySelector('#replay');
const page = document.querySelector('#page');
const main = document.querySelector('#main');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(any-pointer: fine)');
const compact = matchMedia('(max-width: 740px)');
const nativeScrollMotion = CSS.supports('animation-timeline: scroll(root block)');
const tabs = Array.from(document.querySelectorAll('[role=tab]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const share = document.querySelector('#share');
const shareStatus = document.querySelector('#share-status');
const shareFallback = document.querySelector('#share-fallback');
const shareInput = shareFallback.querySelector('input');
const sections = Array.from(document.querySelectorAll('main > section')).reverse();
const navLinks = Array.from(document.querySelectorAll('.header nav a'));
let selectedProject = 0;
let shareTimer;
const requestedMotion = new URLSearchParams(location.search).get('motion');
let motionMode = root.dataset.motionMode ?? (
  requestedMotion === 'on' || requestedMotion === 'off' ? requestedMotion : 'auto'
);
let frame;
let introTimer;
let introReturnFocus;

function motionEnabled() {
  return motionMode === 'on' || (motionMode === 'auto' && !reducedMotion.matches);
}

function syncMotion() {
  const enabled = motionEnabled();
  root.dataset.motion = enabled ? 'on' : 'off';
  motion.setAttribute('aria-pressed', String(enabled));
  motionState.textContent = enabled ? 'on' : 'off';
  if (!enabled) {
    finishIntro();
    clearPointer();
  }
  scheduleScroll();
}

function playIntro(returnFocus) {
  if (introTimer !== undefined) return;
  introReturnFocus = returnFocus;
  root.dataset.intro = 'playing';
  page.inert = true;
  if (motionEnabled() && window.scrollY < hero.offsetHeight / 2) {
    page.classList.remove('entered');
    page.classList.add('awaiting-entry');
  }
  introTimer = setTimeout(finishIntro, 4200);
  if (returnFocus) introSkip.focus({ preventScroll: true });
}

function finishIntro(restoreFocus = false) {
  if (!root.dataset.intro) return;
  const focusWasInIntro = intro.contains(document.activeElement);
  clearTimeout(introTimer);
  introTimer = undefined;
  delete root.dataset.intro;
  page.inert = false;
  if (page.classList.contains('awaiting-entry')) {
    page.classList.remove('awaiting-entry');
    if (motionEnabled()) page.classList.add('entered');
  }
  if (restoreFocus || focusWasInIntro) {
    (introReturnFocus ?? main).focus({ preventScroll: true });
  }
  introReturnFocus = undefined;
}

intro.addEventListener('animationend', event => {
  if (event.target === intro && event.animationName === 'intro-exit') finishIntro();
});
introSkip.addEventListener('click', () => finishIntro(true));
replay.addEventListener('click', () => playIntro(replay));
page.addEventListener('animationend', event => {
  if (event.animationName === 'enter-page' && event.target.classList.contains('enter-actions')) {
    page.classList.remove('entered');
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && root.dataset.intro) finishIntro(true);
});

function syncLocation() {
  const url = new URL(location.href);
  const version = url.searchParams.get('version');
  const project = url.searchParams.get('project');
  edition.value = Array.from(edition.options).some(option => option.value === version) ? version : 'boska';
  root.dataset.edition = edition.value;
  openProject(Math.max(0, panels.findIndex(panel => panel.id === `project-${project}`)));
  scheduleScroll();
}

function openProject(index) {
  const projectChanged = selectedProject !== index;
  selectedProject = index;
  tabs.forEach((tab, tabIndex) => {
    const active = tabIndex === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[tabIndex].hidden = !active;
  });
  if (projectChanged) panels[index].scrollTop = 0;
  shareFallback.hidden = true;
  share.textContent = 'Copy project link';
  shareStatus.textContent = '';
  clearTimeout(shareTimer);
}

function selectProject(index) {
  openProject(index);
  const url = new URL(location.href);
  url.searchParams.set('project', panels[index].id.replace('project-', ''));
  history.replaceState(null, '', url);
}

edition.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('version', edition.value);
  history.pushState(null, '', url);
  syncLocation();
});
window.addEventListener('popstate', syncLocation);

motion.addEventListener('click', () => {
  motionMode = motionEnabled() ? 'off' : 'on';
  try {
    localStorage.setItem('ruyi-motion', motionMode);
  } catch {
    // Keep the current choice for this page.
  }
  const url = new URL(location.href);
  if (url.searchParams.has('motion')) {
    url.searchParams.set('motion', motionMode);
    history.replaceState(null, '', url);
  }
  syncMotion();
  if (motionEnabled()) playIntro(motion);
});
reducedMotion.addEventListener('change', syncMotion);

function setTabOrientation() {
  tabs[0].parentElement.setAttribute('aria-orientation', compact.matches ? 'horizontal' : 'vertical');
}
compact.addEventListener('change', setTabOrientation);
setTabOrientation();

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectProject(index));
  tab.addEventListener('keydown', event => {
    const previous = compact.matches ? 'ArrowLeft' : 'ArrowUp';
    const next = compact.matches ? 'ArrowRight' : 'ArrowDown';
    const target = {
      [previous]: (index + tabs.length - 1) % tabs.length,
      [next]: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    selectProject(target);
    tabs[target].focus();
  });
});

share.addEventListener('click', async () => {
  const url = new URL(location.href);
  url.searchParams.set('project', panels[selectedProject].id.replace('project-', ''));
  url.searchParams.delete('motion');
  url.hash = 'work';
  try {
    await navigator.clipboard.writeText(url.href);
    share.textContent = 'Link copied';
    shareStatus.textContent = 'Project link copied.';
    clearTimeout(shareTimer);
    shareTimer = setTimeout(() => { share.textContent = 'Copy project link'; }, 2200);
  } catch {
    shareInput.value = url.href;
    shareFallback.hidden = false;
    shareInput.focus();
    shareInput.select();
    shareStatus.textContent = 'The project link is ready to copy.';
  }
});

const overview = document.querySelector('#case-overview');
document.querySelector('#read-case').addEventListener('click', () => {
  const project = overview.closest('article');
  const top = overview.getBoundingClientRect().top - project.getBoundingClientRect().top + project.scrollTop;
  overview.focus({ preventScroll: true });
  project.scrollTo({ top, behavior: motionEnabled() ? 'smooth' : 'auto' });
});

function updateScroll() {
  frame = undefined;
  const distance = Math.max(0, window.scrollY);
  const viewportHeight = window.innerHeight;
  const available = root.scrollHeight - viewportHeight;
  const progress = available > 0 ? Math.min(1, distance / available) : 0;
  const checkpoint = header.offsetHeight + viewportHeight * .25;
  const currentSection = sections.find(section => section.getBoundingClientRect().top <= checkpoint);
  const heroDistance = Math.min(distance, hero.offsetHeight);

  header.classList.toggle('scrolled', distance > 12);
  header.style.setProperty('--progress', progress);
  navLinks.forEach(link => {
    if (link.hash === `#${currentSection?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });

  if (!motionEnabled()) return;
  if (!nativeScrollMotion) {
    scene.style.setProperty('--scene-y', `${progress * viewportHeight * -.86}px`);
    scene.style.setProperty('--scene-x', `${progress * window.innerWidth * -.08}px`);
    scene.style.setProperty('--light-y', `${progress * viewportHeight * .21}px`);
    scene.style.setProperty('--form-x', `${progress * window.innerWidth * -.18}px`);
    scene.style.setProperty('--form-y', `${progress * viewportHeight * .59}px`);
    scene.style.setProperty('--form-turn', `${13 - progress * 41}deg`);
  }
  hero.style.setProperty('--photo-y', `${heroDistance * .115}px`);
}

function scheduleScroll() {
  if (frame === undefined) frame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);

function clearPointer() {
  scene.classList.remove('pointer-active');
  portrait.style.removeProperty('--lean-x');
  portrait.style.removeProperty('--lean-y');
}

hero.addEventListener('pointermove', event => {
  if (!motionEnabled() || !finePointer.matches || event.pointerType === 'touch') return;
  const bounds = hero.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  scene.style.setProperty('--pointer-x', `${event.clientX}px`);
  scene.style.setProperty('--pointer-y', `${event.clientY}px`);
  portrait.style.setProperty('--lean-x', `${(0.5 - y / bounds.height) * 9}deg`);
  portrait.style.setProperty('--lean-y', `${(x / bounds.width - 0.5) * 11}deg`);
  scene.classList.add('pointer-active');
});
hero.addEventListener('pointerleave', clearPointer);

syncLocation();
syncMotion();
if (root.dataset.intro) {
  if (getComputedStyle(intro).visibility === 'hidden') finishIntro();
  else playIntro();
}

const acrostic = document.querySelector('.acrostic');
Array.from(acrostic.children).forEach((line, index) => line.style.setProperty('--line-index', index));
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    acrostic.classList.add('is-visible');
    observer.disconnect();
  }, { threshold: .35 });
  observer.observe(acrostic);
}
