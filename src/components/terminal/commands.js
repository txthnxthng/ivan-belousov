import { typeText } from '../../core/output.js';
import { createShellLabel } from './prompt.js';
import './commands.css';

export function commandButton(command) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'terminal-command';
  button.dataset.command = command;
  button.setAttribute('aria-label', command);
  button.textContent = command;
  return button;
}

export function printCommand(output, raw, signal) {
  const line = document.createElement('div');
  line.className = 'command-history';
  const button = commandButton(raw);
  button.textContent = '';
  line.append(createShellLabel(), button);
  output.append(line);
  const step = Math.max(2, Math.ceil(raw.length / 32));
  const printed = typeText(button, raw, signal, 7, step).then(() => { button.textContent = raw; });
  return { line, printed };
}

function commandRow({ name, description }) {
  const row = document.createElement('li');
  row.append(commandButton(name));

  if (description) {
    const detail = document.createElement('span');
    row.className = 'command-row';
    detail.className = 'command-description';
    detail.textContent = description;
    row.append(detail);
  }
  return row;
}

export function createCommandList(entries = []) {
  const list = document.createElement('ul');
  list.className = 'terminal-output command-list';
  for (const entry of entries) list.append(commandRow(entry));
  return list;
}

export async function printCommandList(output, entries, signal) {
  if (signal?.aborted) return;
  const list = createCommandList();
  output.append(list);

  for (const entry of entries) {
    if (signal?.aborted) return;
    const row = commandRow(entry);
    const parts = Array.from(row.children, (node) => {
      const value = node.textContent;
      node.textContent = '';
      return { node, value };
    });
    list.append(row);
    for (const { node, value } of parts) await typeText(node, value, signal, 7);
  }
}
