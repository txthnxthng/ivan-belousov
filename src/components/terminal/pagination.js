import './pagination.css';

function arrow(symbol, label) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = '[ ' + symbol + ' ]';
  button.setAttribute('aria-label', label);
  return button;
}

export function createPagination({ previousLabel, nextLabel, counterLabel, tag = 'div' }) {
  const controls = document.createElement(tag);
  controls.className = 'pagination-controls';
  controls.hidden = true;
  const previous = arrow('←', previousLabel);
  const next = arrow('→', nextLabel);
  const counter = document.createElement('output');
  counter.setAttribute('aria-label', counterLabel);
  controls.append(previous, counter, next);

  controls.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const button = event.key === 'ArrowLeft' ? previous : next;
    button.click();
  });

  function setPosition(position, total) {
    const digits = Math.max(2, String(total).length);
    counter.value = String(position).padStart(digits, '0') + '/' + String(total).padStart(digits, '0');
  }

  return { controls, previous, next, setPosition };
}
