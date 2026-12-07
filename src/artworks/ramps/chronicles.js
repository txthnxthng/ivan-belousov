import { typeText } from '../../core/output.js';
import { galleryPhotos } from '../../components/media/gallery.js';
import { createPagination } from '../../components/terminal/pagination.js';
import { startSlideshow } from './slideshow.js';
import './chronicles.css';

const endpoint = 'https://script.google.com/macros/s/AKfycbwsUaw6tIGjPagntRvU6QShEWFagG4vBE1qC2X_bVqiuY1Q7lzd_GD1DddpGA8ElnYusw/exec';
const requestLimit = 50;
const pageSize = 5;
const loading = 'Загружаем воспоминания…';
const formatDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' });

async function loadMemories(signal) {
  const url = new URL(endpoint);
  url.searchParams.set('limit', String(requestLimit));
  const response = await fetch(url, {
    cache: 'no-store',
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const rows = await response.json();
  if (!Array.isArray(rows)) throw new Error('Unexpected chronicles data');
  return rows.filter((row) => typeof row?.text === 'string' && row.text.trim()).slice(0, requestLimit);
}

function memoryTime({ ts, ts_iso }) {
  let date = new Date(ts ? Number(ts) * 1000 : NaN);
  if (Number.isNaN(date.getTime()) && ts_iso) date = new Date(ts_iso);
  if (Number.isNaN(date.getTime())) return null;

  const time = document.createElement('time');
  time.dateTime = date.toISOString();
  time.textContent = '[' + formatDate.format(date) + ']';
  return time;
}

export async function printChronicles(output, site, projectMarkdown, signal) {
  if (signal?.aborted) return;
  const firstGallery = projectMarkdown.match(/^::gallery[ \t]*\r?\n([\s\S]*?)^::endgallery[ \t]*$/m);
  const photos = galleryPhotos(firstGallery?.[1] ?? '');
  const session = new AbortController();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const panel = document.createElement('section');
  panel.className = 'terminal-output ramps-chronicles';
  const prompt = document.createElement('p');
  prompt.className = 'ramps-shell-prompt';
  const host = document.createElement('span');
  host.className = 'ramps-shell-host';
  host.textContent = 'guest@ramps';
  const directory = document.createElement('span');
  directory.className = 'ramps-shell-directory';
  directory.textContent = '~';
  prompt.append(host, ':', directory, '$ хроники');

  const title = document.createElement('h2');
  title.textContent = 'Хроники технологий и медиа';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = loading;
  const list = document.createElement('div');
  list.className = 'ramps-memories';
  const { controls, previous, next, setPosition } = createPagination({
    previousLabel: 'Предыдущая страница хроник',
    nextLabel: 'Следующая страница хроник',
    counterLabel: 'Страница хроник',
  });
  panel.append(prompt, title, status, list, controls);
  output.append(panel);

  let printing;
  site.startArtwork((mount, onExit) => {
    startSlideshow(mount, photos, session.signal);

    function stop() {
      if (session.signal.aborted) return;
      session.abort();
      printing?.abort();
      list.setAttribute('aria-busy', 'false');
      previous.disabled = next.disabled = true;
      if (status.textContent === loading) status.textContent = 'Загрузка прервана.';
      onExit();
    }

    signal?.addEventListener('abort', stop, { once: true, signal: session.signal });
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') stop();
    }, { signal: session.signal });
    return stop;
  });

  let memories;
  try {
    memories = await loadMemories(session.signal);
  } catch {
    if (!session.signal.aborted) status.textContent = 'Не удалось загрузить воспоминания.';
    return;
  }
  if (session.signal.aborted) return;
  if (!memories.length) {
    status.textContent = 'Пока записей нет.';
    return;
  }

  const pages = Math.ceil(memories.length / pageSize);
  let page = 0;
  async function printPage(index, scroll = false) {
    if (session.signal.aborted || index < 0 || index >= pages) return;
    printing?.abort();
    printing = new AbortController();
    const pageSignal = printing.signal;
    page = index;
    previous.disabled = page === 0;
    next.disabled = page === pages - 1;
    setPosition(page + 1, pages);
    list.replaceChildren();
    list.setAttribute('aria-busy', 'true');
    if (scroll && panel.getBoundingClientRect().top < 0) {
      panel.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
    }

    for (const memory of memories.slice(page * pageSize, (page + 1) * pageSize)) {
      const entry = document.createElement('article');
      entry.className = 'ramps-memory';
      const time = memoryTime(memory);
      if (time) entry.append(time);
      const text = document.createElement('p');
      entry.append(text);
      list.append(entry);
      if (reducedMotion.matches) text.textContent = memory.text;
      else await typeText(text, memory.text, pageSignal, 5, Math.max(4, Math.ceil(memory.text.length / 160)));
      if (pageSignal.aborted) return;
    }
    list.setAttribute('aria-busy', 'false');
  }

  previous.addEventListener('click', () => void printPage(page - 1, true), { signal: session.signal });
  next.addEventListener('click', () => void printPage(page + 1, true), { signal: session.signal });
  status.hidden = true;
  controls.hidden = false;
  await printPage(0);
}
