import './footer.css';

const footer = document.getElementById('site-footer');
const root = document.documentElement;
const viewport = window.visualViewport;

function syncFooterInset() {
  const inset = Math.max(0, root.clientHeight - viewport.height - viewport.offsetTop);
  root.style.setProperty('--terminal-footer-inset', `${inset}px`);
}

const observer = new ResizeObserver(() => {
  root.style.setProperty('--terminal-footer-height', `${Math.ceil(footer.getBoundingClientRect().height)}px`);
});
observer.observe(footer);

if (viewport) {
  viewport.addEventListener('resize', syncFooterInset);
  viewport.addEventListener('scroll', syncFooterInset);
  syncFooterInset();
}
