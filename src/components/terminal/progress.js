import './progress.css';

export function createLoadingStatus(label) {
  const status = document.createElement('span');
  status.setAttribute('role', 'status');

  const gauge = document.createElement('span');
  gauge.className = 'terminal-progress';
  gauge.setAttribute('aria-hidden', 'true');
  gauge.textContent = '[----------]';

  const marker = document.createElement('span');
  marker.className = 'terminal-progress-marker';
  marker.textContent = '=>';
  gauge.append(marker);
  status.append(gauge, ' ' + label);

  return status;
}
