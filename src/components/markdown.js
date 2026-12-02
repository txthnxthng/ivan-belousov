import { marked } from 'marked';
import DOMPurify from 'dompurify';
import { typeText } from '../core/output.js';
import { asset } from '../content/assets.js';
import { printGallery } from './media/gallery.js';
import { wrapPhoto, printPhoto } from './media/photo.js';
import { createVideoPlayer } from './media/video.js';
import './markdown.css';

marked.setOptions({ gfm: true, breaks: false });

export async function printMarkdown(output, raw, signal) {
  const lines = raw.split(/\r?\n/);
  let buffer = [];
  const flush = async () => {
    if (!buffer.length) return;
    const tokens = marked.lexer(buffer.join('\n'));
    buffer = [];
    for (const token of tokens) {
      if (signal?.aborted) return;
      const section = document.createElement('div');
      section.className = 'terminal-output markdown';
      section.innerHTML = DOMPurify.sanitize(marked.parser([token]));
      section.querySelectorAll('img, source, video').forEach((node) => {
        if (node.hasAttribute('src')) node.setAttribute('src', asset(node.getAttribute('src')));
      });
      section.querySelectorAll('a[href]').forEach((node) => {
        const href = node.getAttribute('href');
        if (href.startsWith('media/')) node.setAttribute('href', asset(href));
        if (/^https?:\/\//i.test(href)) { node.target = '_blank'; node.rel = 'noopener noreferrer'; }
      });
      const nodes = [];
      const walker = document.createTreeWalker(section, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        if (node instanceof HTMLImageElement || node.nodeType === Node.TEXT_NODE) nodes.push(node);
      }
      const parts = nodes.map((node) => {
        if (node instanceof HTMLImageElement) return { node, frame: wrapPhoto(node) };
        const value = node.textContent;
        node.textContent = '';
        return { node, value };
      });
      output.append(section);
      for (const { node, value, frame } of parts) {
        if (signal?.aborted) return;
        if (frame) {
          await printPhoto(node, frame, signal);
          continue;
        }
        await typeText(node, value, signal, 5, 2);
      }
    }
  };
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (line.trim() === '::gallery') {
      const end = lines.findIndex((entry, position) => position > index && entry.trim() === '::endgallery');
      if (end !== -1) {
        await flush();
        if (signal?.aborted) return;
        const slides = DOMPurify.sanitize(marked.parse(lines.slice(index + 1, end).join('\n')), {
          RETURN_DOM_FRAGMENT: true,
        });
        const photos = Array.from(slides.querySelectorAll('img[src]'), (image) => ({
          src: asset(image.getAttribute('src')),
          alt: image.alt,
        }));
        await printGallery(output, photos, signal);
        if (signal?.aborted) return;
        index = end;
        continue;
      }
    }
    const directive = line.trim();
    const player = createVideoPlayer(directive);
    const artwork = directive.match(/^::artwork\{id="([^"]+)"\}$/);
    if (player || artwork) {
      await flush();
      if (signal?.aborted) return;
      if (player) {
        output.append(player);
      } else {
        const note = document.createElement('div');
        note.className = 'terminal-output';
        note.textContent = `[artwork: ${artwork[1]}] run ${artwork[1]}`;
        output.append(note);
      }
    } else buffer.push(line);
  }
  await flush();
}
