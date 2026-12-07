(() => {
  const gallery = document.querySelector('[data-photo-gallery]');
  const pointerLight = document.querySelector('.pointer-light');
  const dialog = document.querySelector('.photo-dialog');
  const photoFrame = dialog.querySelector('.photo-frame');
  const largePhoto = dialog.querySelector('.photo-large');
  const photoSubtitle = photoFrame.querySelector('.poster-subtitle');
  const videoPlayer = dialog.querySelector('.video-player');
  const videoLink = dialog.querySelector('.photo-video-link');
  const photoTitle = dialog.querySelector('#photo-title');
  const photoCaption = dialog.querySelector('#photo-caption');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrowScreen = matchMedia('(max-width: 740px)');
  let activeTrigger;
  let zoom;

  const projectMedia = Array.from(document.querySelectorAll('.project-photo, .project-video'), trigger => {
    const image = trigger.querySelector('img');
    const youtubeId = trigger.dataset.youtubeId;
    const media = {
      src: image?.src,
      alt: image?.alt,
      title: trigger.closest('figure').querySelector('figcaption').textContent.trim(),
      caption: trigger.closest('.budbear-case')?.querySelector('h4')?.textContent.trim() ??
        trigger.closest('article').querySelector('h3').textContent.trim(),
      subtitle: trigger.dataset.previewSubtitle,
      showInGallery: !trigger.closest('[data-experience]')
    };
    if (trigger.matches('.project-video')) {
      if (!/^[\w-]{11}$/.test(youtubeId ?? '')) return null;
      if (image) watchVideoThumbnail(image);
      media.video = { youtubeId, href: trigger.href };
      trigger.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
            event.shiftKey || event.altKey) return;
        event.preventDefault();
        openMedia(media, trigger);
      });
    } else {
      trigger.addEventListener('click', () => openMedia(media, trigger));
    }
    return media;
  }).filter(Boolean);

  function canAnimate() {
    return document.documentElement.dataset.motion !== 'off' && !reducedMotion.matches;
  }

  function watchVideoThumbnail(image) {
    function hideBrokenThumbnail() { image.hidden = true; }
    image.addEventListener('error', hideBrokenThumbnail, { once: true });
    if (image.complete && !image.naturalWidth) hideBrokenThumbnail();
  }

  let pointerFrame;
  let pointerIdleTimer;
  let pointerX;
  let pointerY;

  function paintPointer() {
    pointerFrame = undefined;
    pointerLight.style.setProperty('--pointer-x', `${pointerX}px`);
    pointerLight.style.setProperty('--pointer-y', `${pointerY}px`);
    pointerLight.classList.add('is-active');
    clearTimeout(pointerIdleTimer);
    pointerIdleTimer = setTimeout(hidePointer, 700);
  }

  function hidePointer() {
    if (pointerFrame !== undefined) cancelAnimationFrame(pointerFrame);
    pointerFrame = undefined;
    clearTimeout(pointerIdleTimer);
    pointerLight.classList.remove('is-active');
  }

  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !canAnimate()) return;
    if (event.target instanceof HTMLIFrameElement) {
      hidePointer();
      return;
    }
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (pointerFrame === undefined) pointerFrame = requestAnimationFrame(paintPointer);
  }, { passive: true });

  document.documentElement.addEventListener('pointerleave', hidePointer);
  document.addEventListener('pointerout', event => {
    if (!event.relatedTarget || event.relatedTarget instanceof HTMLIFrameElement) hidePointer();
  });
  window.addEventListener('blur', hidePointer);

  const tiles = projectMedia.filter(media => media.showInGallery && !media.video).map(media => {
    const { src, title } = media;
    const tile = document.createElement('button');
    tile.className = 'gallery-tile';
    tile.type = 'button';
    tile.setAttribute('aria-label', `${gallery.dataset.openLabel} ${title}`);
    tile.setAttribute('aria-haspopup', 'dialog');
    if (src) {
      const photo = document.createElement('img');
      photo.src = src;
      photo.alt = '';
      photo.loading = 'lazy';
      photo.decoding = 'async';
      tile.append(photo);
    }
    tile.addEventListener('click', () => openMedia(media, tile));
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

  function openMedia({ src, alt, title, caption, subtitle, video }, trigger) {
    if (dialog.open) return;
    photoTitle.textContent = title;
    photoCaption.textContent = caption;
    activeTrigger = trigger;
    photoFrame.hidden = Boolean(video);
    photoSubtitle.hidden = !subtitle;
    photoSubtitle.textContent = subtitle ?? '';
    videoPlayer.hidden = !video;
    videoLink.hidden = !video;
    if (video) {
      const frame = document.createElement('iframe');
      frame.title = title;
      frame.src = `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1&playsinline=1`;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      frame.allowFullscreen = true;
      videoPlayer.replaceChildren(frame);
      videoLink.href = video.href;
    } else {
      largePhoto.src = src;
      largePhoto.alt = alt;
    }
    dialog.showModal();
    if (!video && canAnimate()) {
      zoom = photoFrame.animate([
        { transform: 'scale(.82)', opacity: .55 },
        { transform: 'scale(1)', opacity: 1 }
      ], { duration: 320, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    }
  }

  dialog.querySelector('.photo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    zoom?.cancel();
    videoPlayer.replaceChildren();
    videoPlayer.hidden = true;
    videoLink.hidden = true;
    videoLink.removeAttribute('href');
    activeTrigger?.focus({ preventScroll: true });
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
