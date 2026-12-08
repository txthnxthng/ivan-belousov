import { printMedia } from './media.js';

export function wrapPhoto(image) {
  const media = image.closest('picture') ?? image;
  const frame = document.createElement('span');
  frame.className = 'terminal-photo';
  frame.hidden = true;
  media.before(frame);
  frame.append(media);
  return frame;
}

export function printPhoto(image, frame, signal) {
  if (signal.aborted) return;
  image.loading = 'eager';
  frame.hidden = false;
  return printMedia(image, frame, 'image', () => image.decode().then(() => true), signal);
}
