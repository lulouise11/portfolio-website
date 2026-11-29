(() => {
  const gallery = document.querySelector('[data-photo-gallery]');
  const dialog = document.querySelector('.photo-dialog');
  const largePhoto = dialog.querySelector('.photo-large');
  const photoTitle = dialog.querySelector('#photo-title');
  const photoCaption = dialog.querySelector('#photo-caption');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrowScreen = matchMedia('(max-width: 740px)');
  const base = new URL('assets/gallery/', document.currentScript.src);
  let activeButton;
  let zoom;

  // One record per gallery slot. Replace its image and caption when the originals arrive.
  const photos = Array.from({ length: 24 }, (_, index) => ({
    file: `placeholder-${index + 1}.webp`,
    title: `Photo ${index + 1}`,
    caption: 'Placeholder caption for this photo.'
  }));

  function canAnimate() {
    return document.documentElement.dataset.motion !== 'off' && !reducedMotion.matches;
  }

  const tiles = photos.map(({ file, title }, index) => {
    const tile = document.createElement('button');
    const photo = document.createElement('img');
    tile.className = 'gallery-tile';
    tile.type = 'button';
    tile.setAttribute('aria-label', `Open ${title.toLowerCase()}`);
    tile.setAttribute('aria-haspopup', 'dialog');
    tile.dataset.photoIndex = index;
    photo.src = new URL(file, base);
    photo.alt = '';
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.width = 254;
    photo.height = 254;
    tile.append(photo);
    return tile;
  });
  gallery.append(...tiles);

  gallery.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canAnimate()) return;
    const tile = event.target.closest('.gallery-tile');
    if (!tile) return;
    const bounds = tile.getBoundingClientRect();
    tile.style.setProperty('--tilt-x', `${(.5 - (event.clientY - bounds.top) / bounds.height) * 13}deg`);
    tile.style.setProperty('--tilt-y', `${((event.clientX - bounds.left) / bounds.width - .5) * 13}deg`);
  });

  gallery.addEventListener('pointerout', event => {
    const tile = event.target.closest('.gallery-tile');
    if (!tile || tile.contains(event.relatedTarget)) return;
    tile.style.removeProperty('--tilt-x');
    tile.style.removeProperty('--tilt-y');
  });

  gallery.addEventListener('click', event => {
    const tile = event.target.closest('.gallery-tile');
    if (!tile) return;
    const { file, title, caption } = photos[Number(tile.dataset.photoIndex)];
    largePhoto.src = new URL(file, base);
    photoTitle.textContent = title;
    photoCaption.textContent = caption;
    activeButton = tile;
    dialog.showModal();
    if (canAnimate()) {
      zoom = largePhoto.animate([
        { transform: 'scale(.82)', opacity: .55 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: 320, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  });

  dialog.querySelector('.photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    zoom?.cancel();
    activeButton?.focus({ preventScroll: true });
  });

  const experience = document.querySelector('[data-experience]');
  const tablist = experience.querySelector('[role="tablist"]');
  const tabs = [...tablist.querySelectorAll('[role="tab"]')];
  const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function setOrientation() {
    tablist.setAttribute('aria-orientation', narrowScreen.matches ? 'horizontal' : 'vertical');
  }

  function selectExperience(index) {
    tabs.forEach((tab, tabIndex) => {
      const active = index === tabIndex;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[tabIndex].hidden = !active;
    });
  }

  setOrientation();
  narrowScreen.addEventListener('change', setOrientation);
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectExperience(index));
    tab.addEventListener('keydown', event => {
      const previous = narrowScreen.matches ? 'ArrowLeft' : 'ArrowUp';
      const next = narrowScreen.matches ? 'ArrowRight' : 'ArrowDown';
      const targets = {
        [previous]: (index + tabs.length - 1) % tabs.length,
        [next]: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      const target = targets[event.key];
      if (!Number.isInteger(target)) return;
      event.preventDefault();
      selectExperience(target);
      tabs[target].focus();
    });
  });
})();
