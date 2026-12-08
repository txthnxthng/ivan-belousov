import './styles/main.css';
import './components/terminal/footer.js';
import { CommandRegistry } from './core/registry.js';
import { Output, typeText } from './core/output.js';
import { createCommandList, printCommand } from './components/terminal/commands.js';
import { createShellLabel, printShellLabel } from './components/terminal/prompt.js';
import { registerCommands, routeCommands } from './commands/index.js';

const app = document.getElementById('app');
app.innerHTML = `
  <section id="history" aria-live="polite" aria-relevant="additions"></section>
  <form id="prompt" autocomplete="off" hidden>
    <div class="prompt-line">
      <div class="input-shell">
        <div id="visual-input"><span id="before" aria-hidden="true"></span><span id="cursor" class="block-cursor" aria-hidden="true"> </span><span id="after" aria-hidden="true"></span><span id="input-hint">навигация по сайту осуществляется с помощью интерфейса командной строки. для ознакомления с функционалом введите слово <button class="terminal-command" type="button" data-command="команды">"команды"</button></span></div>
        <input id="real-input" aria-label="Командная строка" aria-describedby="input-hint" type="text" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" />
      </div>
    </div>
    <div id="prompt-command-menu" inert><div></div></div>
  </form>`;

const historyElement = document.getElementById('history');
const form = document.getElementById('prompt');
const input = document.getElementById('real-input');
const before = document.getElementById('before');
const after = document.getElementById('after');
const cursor = document.getElementById('cursor');
const hint = document.getElementById('input-hint');
const hintLead = hint.firstChild;
const hintButton = hint.querySelector('button');
const hintMessage = hintLead.data;
const hintCommand = hintButton.textContent;
const promptMenu = document.getElementById('prompt-command-menu');
const shellLabel = createShellLabel();
document.getElementById('visual-input').prepend(shellLabel);
input.style.setProperty('--shell-label-width', shellLabel.textContent.length + 'ch');
const output = new Output(historyElement);
const registry = new CommandRegistry();
const commandHistory = [];
const desktop = window.matchMedia('(pointer: fine)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const viewport = window.visualViewport;
let viewportBeforeTyping;
let tapStartedWithInputFocus;
let historyPosition = 0;
let currentJob = null;
let promptMenuEnabled = false;
let promptAnimation;
let introAnimation;
let introPrinted = false;
let initialScrollTimer;
let activeArtwork;
const site = {
  lang: 'ru',
  navigate: (path) => { const url = path ? `#/${path}` : '#/'; if (location.hash !== url) history.replaceState(null, '', url); },
  clear: ({ showHint = false } = {}) => {
    currentJob?.abort();
    activeArtwork?.stop();
    output.clear();
    promptMenuEnabled = false;
    if (showHint) showIntro();
    window.scrollTo({ top: 0, behavior: 'instant' });
  },
  hidePromptMenu: () => { promptMenuEnabled = false; },
  startArtwork: (start, { command, onStop } = {}) => {
    if (command && activeArtwork?.command === command) {
      activeArtwork.onStop?.();
      activeArtwork.onStop = onStop;
      return;
    }

    activeArtwork?.stop();
    const artwork = { command, onStop };
    artwork.stop = start(app, () => {
      artwork.onStop?.();
      if (activeArtwork !== artwork) return;
      activeArtwork = undefined;
      if (desktop.matches && !form.hidden) input.focus({ preventScroll: true });
    });
    activeArtwork = artwork;
  },
};
promptMenu.firstElementChild.append(createCommandList(registerCommands(registry, site)));
showIntro();

function syncPromptMenu(focused = document.activeElement) {
  const visible = promptMenuEnabled && !currentJob && !form.hidden && !form.classList.contains('is-printing-label')
    && input.value === '' && form.contains(focused);
  promptMenu.classList.toggle('is-visible', visible);
  promptMenu.inert = !visible;
}

form.addEventListener('focusin', () => syncPromptMenu());
form.addEventListener('focusout', (event) => syncPromptMenu(event.relatedTarget));
promptMenu.addEventListener('mousedown', (event) => {
  // Keep the input focused until a tap on a command reaches its click handler.
  if (document.activeElement === input && event.target.closest('button')) event.preventDefault();
});

function showIntro() {
  introAnimation?.abort();
  introPrinted = false;
  hintLead.data = '';
  hintButton.textContent = '';
  hintButton.hidden = true;
  hint.classList.remove('is-fading');
  hint.inert = false;
  hint.hidden = false;
  input.setAttribute('aria-describedby', hint.id);
}

async function printIntro() {
  if (hint.hidden || hint.inert || introPrinted) return;
  showIntro();
  const animation = new AbortController();
  introAnimation = animation;

  await typeText(hintLead, hintMessage, animation.signal, 9, 2);
  if (animation.signal.aborted) return;
  hintButton.hidden = false;
  await typeText(hintButton, hintCommand, animation.signal);
  if (!animation.signal.aborted) introPrinted = true;
}

function dismissIntro() {
  if (hint.hidden) return;
  introAnimation?.abort();
  hint.inert = true;
  input.removeAttribute('aria-describedby');
  if (!hintLead.data) {
    hint.hidden = true;
    return;
  }
  hint.classList.add('is-fading');

  const fade = hint.getAnimations().find((animation) => animation.animationName === 'fade-input-hint');
  if (fade) { return fade.finished.catch(() => {}).then(() => { if (hint.inert) hint.hidden = true; }); }
  hint.hidden = true;
}

function drawInput() {
  const value = input.value;
  const pos = input.selectionStart ?? value.length;
  before.textContent = value.slice(0, pos);
  const char = value[pos] || ' ';
  cursor.textContent = char;
  after.textContent = value.slice(pos + (value[pos] ? 1 : 0));
  if (value && !currentJob) promptMenuEnabled = true;
  if (value && !hint.inert) dismissIntro();
  syncPromptMenu();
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

// Keep the native caret from scrolling to a prompt outside the reading area.
const inputVisibility = new IntersectionObserver(([entry]) => {
  form.classList.toggle('is-input-offscreen', !entry.isIntersecting);
});
inputVisibility.observe(input.parentElement);

function syncMobileKeyboard() {
  if (!viewportBeforeTyping || Math.abs(viewport.width - viewportBeforeTyping.width) > 1) return;

  // Android can hide the software keyboard without blurring the input.
  const heightLost = viewportBeforeTyping.height - viewport.height;
  if (heightLost >= 120) viewportBeforeTyping.keyboardOpened = true;
  else if (viewportBeforeTyping.keyboardOpened && heightLost < 100) input.blur();
}

// Let the tap reach the click handler before focusing and scrolling.
input.addEventListener('mousedown', (event) => {
  if (!desktop.matches && document.activeElement !== input) event.preventDefault();
});
input.addEventListener('focus', () => {
  if (desktop.matches) return;
  if (viewport) viewportBeforeTyping = { width: viewport.width, height: viewport.height, keyboardOpened: false };
  app.classList.add('is-mobile-typing');
  form.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
});
input.addEventListener('blur', () => {
  viewportBeforeTyping = undefined;
  app.classList.remove('is-mobile-typing');
});
viewport?.addEventListener('resize', syncMobileKeyboard);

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
    // Focus within the tap so the browser can open the software keyboard.
    input.focus({ preventScroll: true });
  } else if (!event.target.closest('.terminal-gallery')) {
    input.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'nearest', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
});

async function showPrompt() {
  promptAnimation?.abort();
  const animation = new AbortController();
  promptAnimation = animation;
  form.classList.add('is-printing-label');
  const printed = printShellLabel(shellLabel, animation.signal);
  form.hidden = false;
  if (desktop.matches && document.activeElement === document.body) input.focus({ preventScroll: true });

  await printed;
  if (!animation.signal.aborted) {
    form.classList.remove('is-printing-label');
    syncPromptMenu();
    void printIntro();
  }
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
  promptAnimation?.abort();
  introAnimation?.abort();
  const job = new AbortController();
  currentJob = job;
  syncPromptMenu();
  // Dismiss the software keyboard even for commands that finish immediately.
  if (!desktop.matches) input.blur();
  if (record) {
    const fade = dismissIntro();
    if (fade) await fade;
    if (job.signal.aborted) return;
  }
  form.hidden = true;
  if (!activeArtwork?.command || activeArtwork.command !== registry.match(value)?.name) {
    activeArtwork?.stop();
  }

  let echo;
  if (record) {
    promptMenuEnabled = true;
    commandHistory.push(value);
    historyPosition = commandHistory.length;
    echo = printCommand(output, value, job.signal);
    initialScrollTimer = setTimeout(() => {
      if (job.signal.aborted || reducedMotion.matches) return;
      const middle = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) / 2;
      const distance = echo.line.getBoundingClientRect().bottom - middle;
      if (distance > 0) window.scrollBy({ top: distance, behavior: 'smooth' });
    }, 180);
  }
  input.value = '';
  drawInput();
  try {
    if (echo) await echo.printed;
    if (!job.signal.aborted) await registry.execute(value, { output, signal: job.signal });
  }
  catch (error) { console.error(error); await output.text(`ERROR: ${error.message}`, job.signal); }
  finally {
    if (currentJob === job) {
      currentJob = null;
      void showPrompt();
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
  } else if (event.key === 'Escape') activeArtwork?.stop();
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
    void showPrompt();
  }
});
drawInput();
const isReload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
if (isReload) {
  history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: 'instant' });
}
const initialRoute = isReload ? undefined : routeFromHash();
if (initialRoute) void submit(initialRoute, false);
else void showPrompt();
