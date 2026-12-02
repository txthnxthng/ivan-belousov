const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function typeText(node, value, signal, speed = 9, step = 1) {
  for (let index = 0; index < value.length; index += step) {
    if (signal?.aborted) return;
    node.textContent += value.slice(index, index + step);
    await sleep(speed);
  }
}

export class Output {
  constructor(root) { this.root = root; }
  append(node) { this.root.append(node); }
  clear() { this.root.replaceChildren(); }

  async text(value, signal, speed = 9) {
    const line = document.createElement('div');
    line.className = 'terminal-output plain';
    this.append(line);
    await typeText(line, String(value), signal, speed);
  }
}
