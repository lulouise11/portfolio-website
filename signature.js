const root = document.documentElement;
const edition = document.querySelector('#edition');
const hero = document.querySelector('.hero');
const portrait = document.querySelector('.portrait');
const header = document.querySelector('.header');
const motion = document.querySelector('#motion');
const intro = document.querySelector('.intro');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(any-pointer: fine)');
const compact = matchMedia('(max-width: 740px)');
const tabs = Array.from(document.querySelectorAll('[role=tab]'));
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const share = document.querySelector('#share');
const shareStatus = document.querySelector('#share-status');
const shareFallback = document.querySelector('#share-fallback');
const shareInput = shareFallback.querySelector('input');
const sections = Array.from(document.querySelectorAll('main > section'));
const layeredSections = sections.filter(section => section.querySelector('.section-light'));
const navLinks = Array.from(document.querySelectorAll('.header nav a'));
let selectedProject = 0;
let shareTimer;
let motionPreference = true;
let frame;

try {
  motionPreference = localStorage.getItem('ruyi-motion') !== 'off';
} catch {
  // Keep the preference in memory when storage is unavailable.
}

function motionEnabled() {
  return motionPreference && !reducedMotion.matches;
}

function syncMotion() {
  root.dataset.motion = motionEnabled() ? 'on' : 'off';
  motion.setAttribute('aria-pressed', String(motionEnabled()));
  motion.disabled = reducedMotion.matches;
  if (!motionEnabled()) {
    intro.hidden = true;
    clearPointer();
  }
  scheduleScroll();
}

function syncLocation() {
  const url = new URL(location.href);
  const version = url.searchParams.get('version');
  const project = url.searchParams.get('project');
  edition.value = Array.from(edition.options).some(option => option.value === version) ? version : 'print';
  document.body.dataset.edition = edition.value;
  openProject(Math.max(0, panels.findIndex(panel => panel.id === `project-${project}`)));
  scheduleScroll();
}

function openProject(index) {
  if (selectedProject !== index) panels[index].scrollTop = 0;
  selectedProject = index;
  tabs.forEach((tab, tabIndex) => {
    const active = tabIndex === index;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    panels[tabIndex].hidden = !active;
  });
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
  motionPreference = !motionPreference;
  try {
    localStorage.setItem('ruyi-motion', motionPreference ? 'on' : 'off');
  } catch {
    // Keep the current choice for this page.
  }
  syncMotion();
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

function updateScroll() {
  frame = undefined;
  const distance = Math.max(0, window.scrollY);
  const available = root.scrollHeight - window.innerHeight;
  header.classList.toggle('scrolled', distance > 12);
  root.style.setProperty('--progress', available > 0 ? Math.min(1, distance / available) : 0);

  const checkpoint = header.offsetHeight + window.innerHeight * .25;
  const currentSection = sections.findLast(section => section.getBoundingClientRect().top <= checkpoint);
  navLinks.forEach(link => {
    if (link.hash === `#${currentSection?.id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });

  if (!motionEnabled()) return;
  const heroDistance = Math.min(distance, hero.offsetHeight);
  hero.style.setProperty('--background-y', `${heroDistance * .25}px`);
  hero.style.setProperty('--light-y', `${heroDistance * -.16}px`);
  hero.style.setProperty('--photo-y', `${heroDistance * -.11}px`);
  layeredSections.forEach(section => {
    const bounds = section.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
    const distanceFromCenter = window.innerHeight / 2 - (bounds.top + bounds.height / 2);
    section.style.setProperty('--section-y', `${distanceFromCenter * .22}px`);
  });
}

function scheduleScroll() {
  if (frame === undefined) frame = requestAnimationFrame(updateScroll);
}

window.addEventListener('scroll', scheduleScroll, { passive: true });
window.addEventListener('resize', scheduleScroll);

function clearPointer() {
  hero.classList.remove('pointer-active');
  portrait.style.removeProperty('--lean-x');
  portrait.style.removeProperty('--lean-y');
}

hero.addEventListener('pointermove', event => {
  if (!motionEnabled() || !finePointer.matches || event.pointerType === 'touch') return;
  const bounds = hero.getBoundingClientRect();
  const x = event.clientX - bounds.left;
  const y = event.clientY - bounds.top;
  hero.style.setProperty('--pointer-x', `${x}px`);
  hero.style.setProperty('--pointer-y', `${y}px`);
  portrait.style.setProperty('--lean-x', `${(0.5 - y / bounds.height) * 9}deg`);
  portrait.style.setProperty('--lean-y', `${(x / bounds.width - 0.5) * 11}deg`);
  hero.classList.add('pointer-active');
});
hero.addEventListener('pointerleave', clearPointer);

syncLocation();
syncMotion();
if (motionEnabled() && !location.hash) {
  try {
    if (!sessionStorage.getItem('ruyi-signature-intro')) {
      sessionStorage.setItem('ruyi-signature-intro', 'seen');
      intro.hidden = false;
      intro.addEventListener('animationend', event => {
        if (event.target === intro) intro.hidden = true;
      });
    }
  } catch {
    // The page opens immediately when session storage is unavailable.
  }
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
