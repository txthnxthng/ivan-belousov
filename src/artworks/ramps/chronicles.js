import { typeText } from '../../core/output.js';
import { galleryPhotos } from '../../components/media/gallery.js';
import { createPagination } from '../../components/terminal/pagination.js';
import { createLoadingStatus } from '../../components/terminal/progress.js';
import { startSlideshow } from './slideshow.js';
import './chronicles.css';

const endpoint = 'https://script.google.com/macros/s/AKfycbwsUaw6tIGjPagntRvU6QShEWFagG4vBE1qC2X_bVqiuY1Q7lzd_GD1DddpGA8ElnYusw/exec';
const requestLimit = 50;
const pageSize = 5;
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
  const status = createLoadingStatus('Loading memories...');
  status.className = 'ramps-loading';
  const list = document.createElement('div');
  list.className = 'ramps-memories';
  const { controls, previous, next, setPosition } = createPagination({
    previousLabel: 'Предыдущая страница хроник',
    nextLabel: 'Следующая страница хроник',
    counterLabel: 'Страница хроник',
  });
  const download = document.createElement('p');
  download.hidden = true;
  const link = document.createElement('a');
  link.href = 'https://txthnxthng.itch.io/ramps';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Скачать и запустить виртуальное пространство «Рампы»';
  download.append(link);
  panel.append(prompt, title, status, list, controls, download);
  output.append(panel);

  let printing;
  function stopPanel() {
    if (session.signal.aborted) return;
    session.abort();
    printing?.abort();
    list.setAttribute('aria-busy', 'false');
    previous.disabled = next.disabled = true;
    if (status.querySelector('.terminal-progress')) status.textContent = 'Загрузка прервана.';
  }
  signal?.addEventListener('abort', stopPanel, { once: true, signal: session.signal });

  site.startArtwork((mount, onExit) => {
    const backdrop = new AbortController();
    startSlideshow(mount, photos, backdrop.signal);

    function stop() {
      if (backdrop.signal.aborted) return;
      backdrop.abort();
      onExit();
    }

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') stop();
    }, { signal: backdrop.signal });
    return stop;
  }, { command: 'хроники', onStop: stopPanel });

  let memories;
  try {
    memories = await loadMemories(session.signal);
  } catch {
    if (!session.signal.aborted) status.textContent = 'Не удалось загрузить воспоминания.';
  }
  if (session.signal.aborted) return;
  if (!memories?.length) {
    if (memories) status.textContent = 'Пока записей нет.';
    download.hidden = false;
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
  status.textContent = '[OK] Memories loaded.';
  controls.hidden = false;
  await printPage(0);
  if (!session.signal.aborted) download.hidden = false;
}
