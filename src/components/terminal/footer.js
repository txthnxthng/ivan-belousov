import './footer.css';

const footer = document.getElementById('site-footer');
const root = document.documentElement;

const observer = new ResizeObserver(() => {
  root.style.setProperty('--terminal-footer-height', `${Math.ceil(footer.getBoundingClientRect().height)}px`);
});
observer.observe(footer);
