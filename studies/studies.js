const root = document.documentElement;
const page = document.querySelector('#page');
const intro = document.querySelector('.intro');
const skipIntro = intro.querySelector('.intro-skip');
const replay = document.querySelector('#replay');
const motionButton = document.querySelector('#motion');
const motionValue = document.querySelector('#motion-value');
const designSelect = document.querySelector('#design');
const scene = document.querySelector('.scene');
const welcome = document.querySelector('.welcome');
const portrait = document.querySelector('.portrait');
const header = document.querySelector('.header');
const workIndex = document.querySelector('.work-index');
const reader = document.querySelector('.reader');
const about = document.querySelector('.about');
const navLinks = Array.from(header.querySelectorAll('nav a'));
const tablist = document.querySelector('.case-tabs');
const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const share = document.querySelector('#share');
const shareStatus = document.querySelector('#share-status');
const shareFallback = document.querySelector('#share-fallback');
const shareInput = shareFallback.querySelector('input');
const compact = matchMedia('(max-width: 880px)');
const prefersReduced = matchMedia('(prefers-reduced-motion: reduce)');
const usesPointer = matchMedia('(any-pointer: fine)');
const nativeParallax = CSS.supports('animation-timeline: scroll(root block)');

let motionMode = root.dataset.motionMode || 'auto';
let currentPanel = 0;
let shareTimer;
let scrollFrame;
let introTimer;
let returnFocus;

function motionEnabled() {
  return motionMode === 'on' || (motionMode !== 'off' && !prefersReduced.matches);
}

function syncMotion() {
  const enabled = motionEnabled();
  root.dataset.motion = enabled ? 'on' : 'off';
  motionButton.setAttribute('aria-pressed', String(enabled));
  motionValue.textContent = enabled ? 'on' : 'off';
  if (!enabled) scene.classList.remove('pointer-active');
  scheduleScroll();
}

function playIntro(trigger) {
  if (introTimer !== undefined) return;
  returnFocus = trigger;
  page.inert = true;
  root.dataset.intro = 'playing';
  if (motionEnabled() && window.scrollY < welcome.offsetHeight / 2) {
    page.classList.remove('entered');
    page.classList.add('awaiting-entry');
  }
  introTimer = setTimeout(finishIntro, 3500);
  if (trigger) skipIntro.focus({ preventScroll: true });
}

function finishIntro(restoreFocus = false) {
  if (!root.dataset.intro) return;
  const restore = restoreFocus || intro.contains(document.activeElement);
  clearTimeout(introTimer);
  introTimer = undefined;
  delete root.dataset.intro;
  page.inert = false;
  if (page.classList.contains('awaiting-entry')) {
    page.classList.remove('awaiting-entry');
    if (motionEnabled()) page.classList.add('entered');
  }
  if (restore) (returnFocus || document.querySelector('#main')).focus({ preventScroll: true });
  returnFocus = undefined;
}

intro.addEventListener('animationend', event => {
  if (event.target === intro && event.animationName === 'dismiss-intro') finishIntro();
});
skipIntro.addEventListener('click', () => finishIntro(true));
replay.addEventListener('click', () => playIntro(replay));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && root.dataset.intro) finishIntro(true);
});
reader.addEventListener('animationend', event => {
  if (event.target === reader && event.animationName === 'arrive') page.classList.remove('entered');
});

motionButton.addEventListener('click', () => {
  motionMode = motionEnabled() ? 'off' : 'on';
  try {
    localStorage.setItem('ruyi-motion', motionMode);
  } catch {
    // The current page keeps the choice when storage is unavailable.
  }
  const url = new URL(location.href);
  if (url.searchParams.has('motion')) {
    url.searchParams.set('motion', motionMode);
    history.replaceState(null, '', url);
  }
  syncMotion();
});
prefersReduced.addEventListener('change', () => {
  if (!motionEnabled() && root.dataset.intro) finishIntro();
  syncMotion();
});

function setPanel(index) {
  const changed = currentPanel !== index;
  currentPanel = index;
  tabs.forEach((tab, tabIndex) => {
    const active = tabIndex === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[tabIndex].hidden = !active;
  });

  if (changed) panels[index].scrollTop = 0;
  clearTimeout(shareTimer);
  share.textContent = 'Copy project link';
  shareStatus.textContent = '';
  shareFallback.hidden = true;
}

function syncLocation() {
  const parameters = new URLSearchParams(location.search);
  const design = parameters.get('design') === 'desk' ? 'desk' : 'editorial';
  root.dataset.design = design;
  designSelect.value = design;
  const selected = panels.findIndex(panel => panel.id === `panel-${parameters.get('project')}`);
  setPanel(Math.max(0, selected));
  scheduleScroll();
}

designSelect.addEventListener('change', () => {
  if (designSelect.value === 'original') {
    const original = new URL('../', location.href);
    original.searchParams.set('version', 'boska');
    if (motionMode !== 'auto') original.searchParams.set('motion', motionMode);
    location.assign(original.href);
    return;
  }

  const url = new URL(location.href);
  url.searchParams.set('design', designSelect.value);
  history.pushState(null, '', url);
  syncLocation();
});
window.addEventListener('popstate', syncLocation);
window.addEventListener('pageshow', syncLocation);

function selectPanel(index) {
  setPanel(index);
  const url = new URL(location.href);
  url.searchParams.set('project', panels[index].id.replace('panel-', ''));
  history.replaceState(null, '', url);
}

function updateTabDirection() {
  tablist.setAttribute('aria-orientation', compact.matches ? 'horizontal' : 'vertical');
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectPanel(index));
  tab.addEventListener('keydown', event => {
    const previous = compact.matches ? 'ArrowLeft' : 'ArrowUp';
    const next = compact.matches ? 'ArrowRight' : 'ArrowDown';
    const targets = new Map([
      [previous, (index + tabs.length - 1) % tabs.length],
      [next, (index + 1) % tabs.length],
      ['Home', 0],
      ['End', tabs.length - 1]
    ]);
    if (!targets.has(event.key)) return;
    event.preventDefault();
    const target = targets.get(event.key);
    selectPanel(target);
    tabs[target].focus();
  });
});

compact.addEventListener('change', updateTabDirection);
updateTabDirection();

document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => {
    const target = panels.findIndex(panel => panel.id === `panel-${button.dataset.open}`);
    selectPanel(target);
    panels[target].focus({ preventScroll: true });
    if (compact.matches) {
      reader.scrollIntoView({ block: 'start', behavior: motionEnabled() ? 'smooth' : 'auto' });
    }
  });
});

document.querySelector('#read-brief').addEventListener('click', () => {
  const brief = document.querySelector('#brief');
  const panel = panels[0];
  const behavior = motionEnabled() ? 'smooth' : 'auto';
  brief.focus({ preventScroll: true });
  if (compact.matches) {
    brief.scrollIntoView({ block: 'start', behavior });
  } else {
    const top = brief.getBoundingClientRect().top - panel.getBoundingClientRect().top + panel.scrollTop;
    panel.scrollTo({ top, behavior });
  }
});

share.addEventListener('click', async () => {
  const url = new URL(location.href);
  url.searchParams.set('design', root.dataset.design);
  url.searchParams.set('project', panels[currentPanel].id.replace('panel-', ''));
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
  }
});

function updateScroll() {
  scrollFrame = undefined;
  const viewport = window.innerHeight;
  const distance = Math.max(0, window.scrollY);
  const range = Math.max(1, root.scrollHeight - viewport);
  const progress = Math.min(1, distance / range);
  const marker = header.offsetHeight + viewport * .22;
  const work = compact.matches ? workIndex : reader;
  const current = about.getBoundingClientRect().top <= marker
    ? '#about'
    : work.getBoundingClientRect().top <= marker ? '#work' : '';

  navLinks.forEach(link => {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });

  if (!motionEnabled()) {
    portrait.style.removeProperty('--portrait-offset');
    return;
  }

  if (!nativeParallax) {
    const starTravel = root.dataset.design === 'desk' ? .22 : -.19;
    scene.style.setProperty('--scene-x', `${progress * window.innerWidth * -.08}px`);
    scene.style.setProperty('--scene-y', `${progress * viewport * -.67}px`);
    scene.style.setProperty('--light-y', `${progress * viewport * .23}px`);
    scene.style.setProperty('--star-x', `${progress * window.innerWidth * starTravel}px`);
    scene.style.setProperty('--star-y', `${progress * viewport * .53}px`);
    scene.style.setProperty('--star-tilt', `${-11 + progress * 31}deg`);
  }

  portrait.style.setProperty('--portrait-offset', `${Math.min(distance, welcome.offsetHeight) * .07}px`);
}

function scheduleScroll() {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);

welcome.addEventListener('pointermove', event => {
  if (!motionEnabled() || !usesPointer.matches || event.pointerType === 'touch') return;
  scene.style.setProperty('--cursor-x', `${event.clientX}px`);
  scene.style.setProperty('--cursor-y', `${event.clientY}px`);
  scene.classList.add('pointer-active');
});
welcome.addEventListener('pointerleave', () => scene.classList.remove('pointer-active'));

syncLocation();
syncMotion();
if (root.dataset.intro) {
  if (getComputedStyle(intro).visibility === 'hidden') finishIntro();
  else playIntro();
}
