const projects = [
  {
    key: 'culture',
    title: 'Culture in Translation',
    cover: ['Culture in', 'Translation'],
    discipline: 'Intercultural research',
    question: 'How does the same message change when it moves between cultures?',
    approach: 'Compare versions of a university welcome message. Look for assumptions about politeness, who is expected to ask for help, and which information can safely be left implicit.',
    output: 'An annotated comparison and a revised welcome message that gives new students clearer ways to find support.'
  },
  {
    key: 'campaign',
    title: 'First Week, Together',
    cover: ['First Week,', 'Together'],
    discipline: 'Campaign strategy',
    question: 'How could a welcome campaign make it easier for international students to meet people in their first week?',
    approach: 'Map the moments when newcomers make plans, from receiving their timetable to joining a group chat. Build a message sequence around three small actions they can take on their own terms.',
    output: 'A campaign outline, a first-week message calendar, and sample social posts with an invitation to join a low-pressure meetup.'
  },
  {
    key: 'story',
    title: 'A Place Between',
    cover: ['A Place', 'Between'],
    discipline: 'Editorial storytelling',
    question: 'What does belonging sound like in the words of people building a life across languages?',
    approach: 'Frame a short interview series around ordinary routines. Let each participant choose an object or place that helps them explain what belonging means to them.',
    output: 'An interview guide and an editorial structure for a short written or audio feature.'
  }
];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const edition = document.querySelector('#edition');
const hero = document.querySelector('.hero');
const background = document.querySelector('.hero-background');
const header = document.querySelector('.header');
const intro = document.querySelector('.intro');

function syncEdition() {
  const requested = new URL(location.href).searchParams.get('version');
  const supported = Array.from(edition.options).some(option => option.value === requested);
  edition.value = supported ? requested : 'folio';
  document.body.dataset.edition = edition.value;
}

syncEdition();
edition.addEventListener('change', () => {
  const url = new URL(location.href);
  url.searchParams.set('version', edition.value);
  history.pushState(null, '', url);
  syncEdition();
});
window.addEventListener('popstate', syncEdition);

if (!reducedMotion.matches) {
  let showIntro = true;
  try {
    showIntro = !sessionStorage.getItem('ruyi-intro');
    sessionStorage.setItem('ruyi-intro', 'seen');
  } catch {
    // The rest of the website works when storage is disabled.
  }
  if (showIntro) {
    intro.hidden = false;
    setTimeout(() => { intro.hidden = true; }, 860);
  }
}

let scrollFrame;
function updateScroll() {
  header.classList.toggle('scrolled', window.scrollY > 12);
  if (!reducedMotion.matches) {
    const distance = Math.min(window.scrollY, hero.offsetHeight);
    background.style.setProperty('--parallax', `${distance * .09}px`);
  }
  scrollFrame = undefined;
}
window.addEventListener('scroll', () => {
  if (scrollFrame === undefined) scrollFrame = requestAnimationFrame(updateScroll);
}, { passive: true });
updateScroll();

hero.addEventListener('pointermove', event => {
  if (!finePointer.matches || reducedMotion.matches || edition.value !== 'signal') return;
  const bounds = background.getBoundingClientRect();
  background.style.setProperty('--px', `${event.clientX - bounds.left}px`);
  background.style.setProperty('--py', `${event.clientY - bounds.top}px`);
});
hero.addEventListener('pointerleave', () => {
  background.style.removeProperty('--px');
  background.style.removeProperty('--py');
});

const tabs = Array.from(document.querySelectorAll('[role=tab]'));
const panel = document.querySelector('#project');

function openProject(index, focus = false) {
  const project = projects[index];
  tabs.forEach((tab, tabIndex) => {
    tab.setAttribute('aria-selected', String(tabIndex === index));
    tab.tabIndex = tabIndex === index ? 0 : -1;
  });
  panel.setAttribute('aria-labelledby', tabs[index].id);
  panel.innerHTML = `
    <div class="project-art" data-project="${project.key}" aria-hidden="true"><span>${project.cover.join('<br>')}</span></div>
    <div class="project-copy">
      <p class="eyebrow">${project.discipline} · Sample</p>
      <h3>${project.title}</h3>
      <p>${project.question}</p>
      <details open><summary>Approach</summary><p>${project.approach}</p></details>
      <details><summary>Proposed deliverables</summary><p>${project.output}</p></details>
    </div>`;
  panel.scrollTop = 0;
  if (focus) tabs[index].focus();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => openProject(index));
  tab.addEventListener('keydown', event => {
    const nextIndex = {
      ArrowUp: (index + tabs.length - 1) % tabs.length,
      ArrowDown: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    }[event.key];
    if (nextIndex === undefined) return;
    event.preventDefault();
    openProject(nextIndex, true);
  });
});
openProject(0);

const acrostic = document.querySelector('.acrostic');
Array.from(acrostic.children).forEach((line, index) => line.style.setProperty('--line', index));
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    acrostic.classList.add('is-visible');
    observer.disconnect();
  }, { threshold: .35 });
  observer.observe(acrostic);
}
