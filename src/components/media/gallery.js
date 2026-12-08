import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { asset } from '../../content/assets.js';
import { createPagination } from '../terminal/pagination.js';
import { printPhoto } from './photo.js';

export function galleryPhotos(markdown) {
  const slides = DOMPurify.sanitize(marked.parse(markdown), { RETURN_DOM_FRAGMENT: true });
  return Array.from(slides.querySelectorAll('img[src]'), (image) => ({
    src: asset(image.getAttribute('src')),
    alt: image.alt,
    className: image.className,
  }));
}

function createGallery(photos) {
  const element = document.createElement('figure');
  element.className = 'terminal-gallery terminal-output';
  element.setAttribute('aria-label', 'Фотогалерея');

  const frame = document.createElement('div');
  frame.className = 'gallery-frame';
  frame.hidden = true;

  const { controls, previous, next, setPosition } = createPagination({
    previousLabel: 'Предыдущее фото',
    nextLabel: 'Следующее фото',
    counterLabel: 'Номер фото',
    tag: 'figcaption',
  });
  controls.classList.add('gallery-controls');
  element.append(frame, controls);

  const images = [];
  let current = 0;

  function show(index) {
    current = (index + photos.length) % photos.length;
    let image = images[current];
    if (!image) {
      const { src, alt, className } = photos[current];
      image = new Image();
      image.alt = alt;
      image.className = className;
      image.src = src;
      images[current] = image;
    }
    frame.replaceChildren(image);
    setPosition(current + 1, photos.length);
    return image;
  }

  previous.disabled = next.disabled = photos.length < 2;
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  return { element, frame, controls, image: show(0) };
}

export async function printGallery(output, photos, signal) {
  if (!photos.length || signal?.aborted) return;
  const { element, frame, controls, image } = createGallery(photos);
  output.append(element);
  await printPhoto(image, frame, signal);
  if (frame.hidden) element.remove();
  else controls.hidden = false;
}
