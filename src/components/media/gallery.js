import { printPhoto } from './photo.js';

function arrow(symbol, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `[ ${symbol} ]`;
  button.setAttribute('aria-label', label);
  return button;
}

function createGallery(photos) {
  const element = document.createElement('figure');
  element.className = 'terminal-gallery terminal-output';
  element.setAttribute('aria-label', 'Фотогалерея');

  const frame = document.createElement('div');
  frame.className = 'gallery-frame';
  frame.hidden = true;

  const controls = document.createElement('figcaption');
  controls.className = 'gallery-controls';
  controls.hidden = true;
  const previous = arrow('←', 'Предыдущее фото');
  const next = arrow('→', 'Следующее фото');
  const counter = document.createElement('output');
  counter.setAttribute('aria-label', 'Номер фото');
  controls.append(previous, counter, next);
  element.append(frame, controls);

  const images = [];
  const digits = Math.max(2, String(photos.length).length);
  let current = 0;

  function show(index) {
    current = (index + photos.length) % photos.length;
    let image = images[current];
    if (!image) {
      const { src, alt } = photos[current];
      image = new Image();
      image.alt = alt;
      image.src = src;
      images[current] = image;
    }
    frame.replaceChildren(image);
    counter.value = `${String(current + 1).padStart(digits, '0')}/${String(photos.length).padStart(digits, '0')}`;
    return image;
  }

  previous.disabled = next.disabled = photos.length < 2;
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  element.addEventListener('keydown', (event) => {
    if (photos.length < 2) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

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
