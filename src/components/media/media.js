import { createBlockCursor } from '../../core/output.js';
import { createLoadingStatus } from '../terminal/progress.js';
import './media.css';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

async function waitForMedia(load, signal) {
  const pending = new AbortController();
  const abort = () => pending.abort();
  const timer = setTimeout(abort, 30000);
  signal.addEventListener('abort', abort, { once: true });
  const stopped = new Promise((resolve) => {
    pending.signal.addEventListener('abort', () => resolve(false), { once: true });
  });

  try {
    return await Promise.race([load(pending.signal), stopped]);
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
    pending.abort();
  }
}

async function revealMedia(media, frame, signal) {
  if (reducedMotion.matches) return;

  const cursor = createBlockCursor();
  cursor.classList.add('media-cursor');
  frame.append(cursor);

  const rows = Math.max(1, Math.ceil(frame.clientHeight / 10));
  const timing = { duration: rows * 22, easing: 'steps(' + rows + ')' };
  const reveal = media.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], timing);
  const move = cursor.animate([{ top: '0%' }, { top: 'max(0px, calc(100% - 1.2em))' }], timing);
  const cancel = () => {
    reveal.cancel();
    move.cancel();
    cursor.remove();
  };
  signal.addEventListener('abort', cancel, { once: true });

  try {
    await reveal.finished.catch(() => {});
  } finally {
    signal.removeEventListener('abort', cancel);
    cursor.remove();
  }
}

export async function printMedia(media, frame, kind, load, signal) {
  if (signal.aborted) return;
  const status = createLoadingStatus('Loading ' + kind + '...');
  status.className = 'media-status';
  media.classList.add('media-pending');
  frame.append(status);

  const loaded = await waitForMedia(load, signal);
  if (signal.aborted) {
    status.remove();
    return;
  }
  if (!loaded) {
    status.textContent = '[ERROR] Could not load ' + kind + '.';
    return;
  }

  status.remove();
  media.classList.remove('media-pending');
  await revealMedia(media, frame, signal);
}
