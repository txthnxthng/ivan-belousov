const slideDuration = 11000;
const fadeDuration = 1600;
const darkThemeOpacity = .6;

function slide(src) {
  const image = new Image();
  image.alt = '';
  image.src = src;
  return image;
}

export function startSlideshow(mount, photos, signal) {
  const backdrop = document.createElement('div');
  backdrop.className = 'ramps-chronicles-backdrop';
  backdrop.setAttribute('aria-hidden', 'true');
  mount.append(backdrop);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let themeTimer;

  function setDarkTheme(dark) {
    backdrop.classList.toggle('is-dark', dark);
    mount.classList.toggle('ramps-chronicles-active', Boolean(mount.querySelector('.ramps-chronicles-backdrop.is-dark')));
  }

  const entrance = reducedMotion.matches ? null : backdrop.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: fadeDuration, fill: 'both' },
  );
  // Switch the text theme once the background is dark enough to read it.
  if (entrance) themeTimer = setTimeout(() => setDarkTheme(true), fadeDuration * darkThemeOpacity);
  else setDarkTheme(true);

  let timer;
  let current;
  let index = 0;

  if (photos.length) {
    current = slide(photos[0].src);
    backdrop.append(current);
  }

  async function advance() {
    if (signal.aborted || reducedMotion.matches) return;
    index = (index + 1) % photos.length;
    const next = slide(photos[index].src);
    const loaded = await next.decode().then(() => true, () => false);
    if (signal.aborted) return;

    if (loaded) {
      backdrop.append(next);
      if (!reducedMotion.matches) {
        const fade = next.animate([{ opacity: 0 }, { opacity: 1 }], fadeDuration);
        await fade.finished;
      }
      if (signal.aborted) return;
      current.remove();
      current = next;
    }

    timer = setTimeout(advance, slideDuration);
  }

  if (photos.length > 1 && !reducedMotion.matches) {
    timer = setTimeout(advance, slideDuration);
  }

  signal.addEventListener('abort', () => {
    clearTimeout(timer);
    clearTimeout(themeTimer);
    const opacity = Number(getComputedStyle(backdrop).opacity);
    entrance?.cancel();

    function removeBackdrop() {
      setDarkTheme(false);
      backdrop.remove();
    }

    if (reducedMotion.matches || opacity === 0) {
      removeBackdrop();
      return;
    }

    const exit = backdrop.animate(
      [{ opacity }, { opacity: 0 }],
      { duration: fadeDuration * opacity, fill: 'both' },
    );
    if (opacity > darkThemeOpacity) {
      themeTimer = setTimeout(() => setDarkTheme(false), fadeDuration * (opacity - darkThemeOpacity));
    } else {
      setDarkTheme(false);
    }
    void exit.finished.then(removeBackdrop);
  }, { once: true });
}
