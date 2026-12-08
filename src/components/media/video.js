import { asset } from '../../content/assets.js';
import { printMedia } from './media.js';

function youtubeEmbed(directive) {
  if (!directive) return null;
  const [, kind, value, explicitStart] = directive;
  let id = value;
  let start = explicitStart;

  if (kind === 'url') {
    let source;
    try {
      source = new URL(value);
    } catch {
      return null;
    }
    if (source.protocol !== 'https:') return null;
    if (source.hostname === 'youtu.be') {
      id = source.pathname.slice(1);
    } else if (['www.youtube.com', 'youtube.com', 'm.youtube.com'].includes(source.hostname) && source.pathname === '/watch') {
      id = source.searchParams.get('v');
    } else {
      return null;
    }
    start ??= source.searchParams.get('t')?.match(/^(\d+)s?$/)?.[1];
  }

  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  const url = new URL(`https://www.youtube.com/embed/${id}`);
  url.searchParams.set('playsinline', '1');
  if (start) url.searchParams.set('start', start);
  return url.href;
}

export function createVideoPlayer(line) {
  const youtube = youtubeEmbed(line.match(/^::youtube\{(id|url)="([^"]+)"(?: start="(\d+)")?\}$/));
  if (youtube) {
    const player = document.createElement('iframe');
    player.src = youtube;
    player.title = 'Видеоплеер YouTube';
    player.className = 'youtube-player';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    return player;
  }

  const local = line.match(/^::video\{src="([^"]+)"\}$/);
  if (!local) return null;
  const player = document.createElement('video');
  player.src = asset(local[1]);
  player.controls = true;
  player.preload = 'metadata';
  return player;
}

export function wrapVideo(player) {
  const frame = document.createElement('span');
  frame.className = 'terminal-media video-frame';
  frame.hidden = true;
  player.before(frame);
  frame.append(player);
  return frame;
}

export function printVideo(player, frame, signal) {
  if (signal.aborted) return;
  frame.hidden = false;
  return printMedia(player, frame, 'video', (pending) => new Promise((resolve) => {
    const embedded = player instanceof HTMLIFrameElement;
    const options = { once: true, signal: pending };
    player.addEventListener(embedded ? 'load' : 'loadedmetadata', () => resolve(true), options);
    player.addEventListener('error', () => resolve(false), options);

    if (!embedded) {
      player.preload = 'metadata';
      if (player.error) resolve(false);
      else if (player.readyState >= HTMLMediaElement.HAVE_METADATA) resolve(true);
    }
  }), signal);
}
