import { typeText } from '../../core/output.js';

function createSessionNumber() {
  const key = 'terminal-session-numbers';
  const numbers = Array.from({ length: 9000 }, (_, index) => 1000 + index);
  const pick = (options) => options[Math.floor(Math.random() * options.length)];

  try {
    const previous = sessionStorage.getItem(key)?.split(',').map(Number) ?? [];
    // Reuse the range after it is exhausted, while still skipping the last number.
    const used = new Set(previous.length >= numbers.length ? previous.slice(-1) : previous);
    const number = pick(numbers.filter((number) => !used.has(number)));
    used.add(number);
    sessionStorage.setItem(key, [...used].join(','));
    return number;
  } catch {
    return pick(numbers);
  }
}

const parts = [
  { text: createSessionNumber() + '@txthnxthng', className: 'shell-user' },
  { text: ':' },
  { text: '~', className: 'shell-directory' },
  { text: '$' },
];

export function createShellLabel() {
  const label = document.createElement('span');
  label.className = 'shell-label';
  label.setAttribute('aria-hidden', 'true');

  for (const { text, className } of parts) {
    const part = document.createElement('span');
    if (className) part.className = className;
    part.textContent = text;
    label.append(part);
  }

  return label;
}

export async function printShellLabel(label, signal) {
  const segments = Array.from(label.children);
  for (const segment of segments) segment.textContent = '';
  for (const [index, { text }] of parts.entries()) {
    if (signal.aborted) return;
    await typeText(segments[index], text, signal, 9);
  }
}
