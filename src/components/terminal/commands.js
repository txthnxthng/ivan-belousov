import { typeText } from '../../core/output.js';
import './commands.css';

export function commandButton(command) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'terminal-command';
  button.dataset.command = command;
  button.textContent = command;
  return button;
}

export function printCommand(output, raw) {
  const line = document.createElement('div');
  line.className = 'command-history';
  line.append('> ', commandButton(raw));
  output.append(line);
  return line;
}

export async function printCommandList(output, entries, signal) {
  if (signal?.aborted) return;
  const list = document.createElement('ul');
  list.className = 'terminal-output command-list';
  output.append(list);
  for (const { name, description } of entries) {
    const item = document.createElement('li');
    const button = commandButton(name);
    button.textContent = '';
    button.setAttribute('aria-label', name);
    const cursor = document.createElement('span');
    cursor.className = 'block-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.textContent = ' ';
    const label = document.createElement('span');
    label.append(button, cursor);
    item.append(label);
    const descriptionText = document.createTextNode('');
    if (description) {
      const detail = document.createElement('span');
      item.className = 'command-row';
      detail.className = 'command-description';
      detail.append(descriptionText);
      item.append(detail);
    }
    list.append(item);
    for (const [node, value] of [[button, name], [descriptionText, description]]) {
      if (!value || signal?.aborted) break;
      node.after(cursor);
      await typeText(node, value, signal, 7);
      node.textContent = value;
    }
    cursor.remove();
    if (signal?.aborted) return;
  }
}
