import { asset } from '../../content/assets.js';
import './media.css';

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
    player.className = 'terminal-media youtube-player';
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
  player.className = 'terminal-media';
  return player;
}
