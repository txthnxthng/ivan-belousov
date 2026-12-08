const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function createBlockCursor() {
  const cursor = document.createElement('span');
  cursor.className = 'block-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.textContent = ' ';
  return cursor;
}

export async function typeText(node, value, signal, speed = 9, step = 1) {
  if (!value || signal?.aborted) return;

  const text = node instanceof Text ? node : node.appendChild(document.createTextNode(''));
  if (reducedMotion.matches || !value.trim()) {
    text.appendData(value);
    return;
  }

  const cursor = createBlockCursor();
  cursor.classList.add('typing-cursor');
  text.after(cursor);
  const removeCursor = () => cursor.remove();
  signal?.addEventListener('abort', removeCursor, { once: true });
  const characters = Array.from(value);

  try {
    for (let index = 0; index < characters.length; index += step) {
      if (signal?.aborted) return;
      text.appendData(characters.slice(index, index + step).join(''));
      await sleep(speed);
    }
  } finally {
    signal?.removeEventListener('abort', removeCursor);
    removeCursor();
  }
}

export class Output {
  #lifetime = new AbortController();

  constructor(root) { this.root = root; }
  get signal() { return this.#lifetime.signal; }
  append(node) { this.root.append(node); }

  clear() {
    this.#lifetime.abort();
    this.root.replaceChildren();
    this.#lifetime = new AbortController();
  }

  async text(value, signal, speed = 9) {
    const line = document.createElement('div');
    line.className = 'terminal-output plain';
    this.append(line);
    await typeText(line, String(value), signal, speed);
  }
}
