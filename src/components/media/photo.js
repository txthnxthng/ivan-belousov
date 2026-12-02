import './media.css';

export function wrapPhoto(image) {
  const media = image.closest('picture') ?? image;
  const frame = document.createElement('span');
  frame.className = 'terminal-photo';
  frame.hidden = true;
  media.before(frame);
  frame.append(media);
  return frame;
}

export async function printPhoto(image, frame, signal) {
  image.loading = 'eager';
  const loaded = await image.decode().then(() => true, () => false);
  if (signal?.aborted) return;
  frame.hidden = false;
  if (!loaded || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const cursor = document.createElement('span');
  cursor.className = 'block-cursor photo-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.textContent = ' ';
  frame.append(cursor);

  const rows = Math.max(1, Math.ceil(image.offsetHeight / 10));
  const timing = { duration: rows * 22, easing: `steps(${rows})` };
  const reveal = image.animate(
    [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }],
    timing,
  );
  const move = cursor.animate([{ top: '0%' }, { top: 'max(0px, calc(100% - 1.2em))' }], timing);
  const finish = () => { reveal.finish(); move.finish(); };
  signal?.addEventListener('abort', finish, { once: true });
  try {
    await reveal.finished;
  } finally {
    signal?.removeEventListener('abort', finish);
    cursor.remove();
  }
}
