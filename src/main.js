import './styles/main.css';
import './components/terminal/footer.js';
import { CommandRegistry } from './core/registry.js';
import { Output } from './core/output.js';
import { printCommand } from './components/terminal/commands.js';
import { registerCommands, routeCommands } from './commands/index.js';

const app = document.getElementById('app');
app.innerHTML = `
  <section id="history" aria-live="polite" aria-relevant="additions"></section>
  <form id="prompt" autocomplete="off">
    <span aria-hidden="true" class="prompt-sign">&gt;</span>
    <div class="input-shell">
      <div id="visual-input"><span id="before" aria-hidden="true"></span><span id="cursor" class="block-cursor" aria-hidden="true"> </span><span id="after" aria-hidden="true"></span><span id="input-hint">навигация по сайту осуществляется с помощью интерфейса командной строки. для ознакомления с функционалом введите слово <button class="terminal-command" type="button" data-command="команды">"команды"</button></span></div>
      <input id="real-input" aria-label="Terminal command" aria-describedby="input-hint" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" />
    </div>
  </form>`;

const historyElement = document.getElementById('history');
const form = document.getElementById('prompt');
const input = document.getElementById('real-input');
const before = document.getElementById('before');
const after = document.getElementById('after');
const cursor = document.getElementById('cursor');
const hint = document.getElementById('input-hint');
const output = new Output(historyElement);
const registry = new CommandRegistry();
const commandHistory = [];
const desktop = window.matchMedia('(pointer: fine)');
const viewport = window.visualViewport;
let viewportBeforeTyping;
let tapStartedWithInputFocus;
let historyPosition = 0;
let currentJob = null;
let initialScrollTimer;
let artworkStop = null;
const site = {
  lang: 'ru',
  navigate: (path) => { const url = path ? `#/${path}` : '#/'; if (location.hash !== url) history.replaceState(null, '', url); },
  clear: () => {
    currentJob?.abort();
    artworkStop?.();
    output.clear();
    app.style.minHeight = '';
  },
  startArtwork: (start) => {
    artworkStop?.();
    artworkStop = start(app, () => {
      artworkStop = null;
      if (desktop.matches && !form.hidden) input.focus({ preventScroll: true });
    });
  },
};
registerCommands(registry, site);

function drawInput() {
  const value = input.value;
  const pos = input.selectionStart ?? value.length;
  before.textContent = value.slice(0, pos);
  const char = value[pos] || ' ';
  cursor.textContent = char;
  after.textContent = value.slice(pos + (value[pos] ? 1 : 0));
  hint.hidden = value.length > 0;
}
function submitCompleteCommand() {
  drawInput();
  if (!form.hidden && registry.has(input.value)) void submit(input.value);
}

input.addEventListener('input', (event) => {
  if (event.isComposing) drawInput();
  else submitCompleteCommand();
});
input.addEventListener('compositionend', submitCompleteCommand);
input.addEventListener('click', drawInput);
input.addEventListener('keyup', drawInput);
input.addEventListener('select', drawInput);
function syncDockedPrompt() {
  if (!viewportBeforeTyping) return;
  app.style.setProperty('--terminal-viewport-top', `${Math.max(0, viewport.offsetTop)}px`);
  if (Math.abs(viewport.width - viewportBeforeTyping.width) > 1) return;

  // Android can hide the software keyboard without blurring the input.
  const heightLost = viewportBeforeTyping.height - viewport.height;
  if (heightLost >= 120) viewportBeforeTyping.keyboardOpened = true;
  else if (viewportBeforeTyping.keyboardOpened && heightLost < 100) input.blur();
}

function dockPrompt() {
  if (desktop.matches || app.classList.contains('is-mobile-typing')) return;
  if (viewport) viewportBeforeTyping = { width: viewport.width, height: viewport.height, keyboardOpened: false };
  app.classList.add('is-mobile-typing');
  syncDockedPrompt();
}

hint.addEventListener('mousedown', (event) => {
  // Keep the dock in place until the command button receives its click.
  if (!desktop.matches && document.activeElement === input) event.preventDefault();
});
input.addEventListener('focus', dockPrompt);
input.addEventListener('blur', () => {
  viewportBeforeTyping = undefined;
  app.classList.remove('is-mobile-typing');
});
viewport?.addEventListener('resize', syncDockedPrompt);
viewport?.addEventListener('scroll', syncDockedPrompt);

app.addEventListener('pointerdown', (event) => {
  // Remember focus before the browser moves it as part of the tap.
  if (!desktop.matches && event.isPrimary) tapStartedWithInputFocus = document.activeElement === input;
});
app.addEventListener('pointercancel', () => {
  tapStartedWithInputFocus = undefined;
});
app.addEventListener('click', (event) => {
  const mobile = !desktop.matches;
  const wasTyping = tapStartedWithInputFocus ?? (document.activeElement === input);
  tapStartedWithInputFocus = undefined;
  const button = event.target.closest('button[data-command]');
  if (button) {
    void submit(button.dataset.command);
    return;
  }
  if (form.hidden || window.getSelection()?.toString()) return;
  if (mobile && wasTyping) {
    input.blur();
    return;
  }

  const control = event.target.closest('a, button, input, textarea, select, video, audio, iframe, [contenteditable]');
  if (control && (!mobile || control !== input)) return;
  if (mobile) {
    // Dock before focusing, within the tap that opens the software keyboard.
    dockPrompt();
    input.focus({ preventScroll: true });
  } else if (!event.target.closest('.terminal-gallery')) {
    input.focus();
    form.scrollIntoView({ block: 'nearest' });
  }
});

function showPrompt() {
  form.hidden = false;
  if (desktop.matches && document.activeElement === document.body) input.focus({ preventScroll: true });
}

function cancelInitialScroll() {
  clearTimeout(initialScrollTimer);
}

for (const event of ['pointerdown', 'touchmove', 'wheel', 'keydown']) {
  window.addEventListener(event, cancelInitialScroll, { passive: true });
}

async function submit(raw, record = true) {
  const value = raw.trim();
  if (!value) return;
  cancelInitialScroll();
  currentJob?.abort();
  const job = new AbortController();
  currentJob = job;
  // Dismiss the software keyboard even for commands that finish immediately.
  if (!desktop.matches) input.blur();
  form.hidden = true;
  artworkStop?.();
  if (record) {
    commandHistory.push(value);
    historyPosition = commandHistory.length;
    const commandLine = printCommand(output, value);
    initialScrollTimer = setTimeout(() => {
      if (job.signal.aborted || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const middle = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) / 2;
      const distance = commandLine.getBoundingClientRect().bottom - middle;
      if (distance <= 0) return;

      // Keep short output centered after the temporary scroll space is removed.
      const target = window.scrollY + distance;
      const requiredHeight = Math.ceil(target + document.documentElement.clientHeight);
      if (requiredHeight > (parseFloat(app.style.minHeight) || 0)) app.style.minHeight = `${requiredHeight}px`;
      window.scrollTo({ top: target, behavior: 'smooth' });
    }, 180);
  }
  input.value = ''; drawInput();
  try { await registry.execute(value, { output, signal: job.signal }); }
  catch (error) { console.error(error); await output.text(`ERROR: ${error.message}`, job.signal); }
  finally {
    if (currentJob === job) {
      currentJob = null;
      showPrompt();
    }
  }
}
form.addEventListener('submit', (event) => {
  event.preventDefault();
  void submit(input.value);
});
input.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    historyPosition = Math.max(0, historyPosition - 1);
    input.value = commandHistory[historyPosition] || '';
    input.setSelectionRange(input.value.length, input.value.length);
    drawInput();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    historyPosition = Math.min(commandHistory.length, historyPosition + 1);
    input.value = commandHistory[historyPosition] || '';
    input.setSelectionRange(input.value.length, input.value.length);
    drawInput();
  } else if (event.key === 'Tab') {
    const names = registry.entries().map((command) => command.name);
    const matches = names.filter((name) => name.startsWith(input.value));
    if (!event.shiftKey && matches.length === 1) {
      event.preventDefault();
      input.value = `${matches[0]} `;
      submitCompleteCommand();
    }
  } else if (event.key === 'Escape' && artworkStop) artworkStop();
});

function routeFromHash() {
  const path = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
  return routeCommands.get(path);
}
window.addEventListener('hashchange', () => {
  const command = routeFromHash();
  cancelInitialScroll();
  site.clear();
  if (command) void submit(command, false);
  else {
    currentJob = null;
    showPrompt();
  }
});
drawInput();
if (performance.getEntriesByType('navigation')[0]?.type === 'reload') {
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
} else {
  const initialRoute = routeFromHash();
  if (initialRoute) void submit(initialRoute, false);
}
// Desktop starts ready to type; on mobile don't force the virtual keyboard open.
if (desktop.matches && !form.hidden) input.focus();
