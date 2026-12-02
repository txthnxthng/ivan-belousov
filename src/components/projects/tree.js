import { commandButton } from '../terminal/commands.js';
import './tree.css';

function treeLine(prefix, content) {
  const line = document.createElement('div');
  line.className = 'project-tree-line';
  const branch = document.createElement('span');
  branch.className = 'project-tree-branch';
  branch.setAttribute('aria-hidden', 'true');
  branch.textContent = prefix;
  line.append(branch, content);
  return line;
}

export function createProjectTree(projectGroups) {
  const tree = document.createElement('ul');
  tree.className = 'project-tree';
  tree.setAttribute('role', 'list');
  for (const [groupIndex, { title, entries }] of projectGroups.entries()) {
    const isLastGroup = groupIndex === projectGroups.length - 1;
    const group = document.createElement('li');
    const heading = document.createElement('strong');
    heading.textContent = title;
    const branches = document.createElement('ul');
    branches.setAttribute('role', 'list');
    for (const [index, { name, year }] of entries.entries()) {
      const row = document.createElement('li');
      const label = document.createElement('span');
      label.append(commandButton(name));
      if (year) label.append(` (${year})`);

      const indent = isLastGroup ? '    ' : '│   ';
      const branch = index === entries.length - 1 ? '└── ' : '├── ';
      row.append(treeLine(indent + branch, label));
      branches.append(row);
    }
    group.append(treeLine(isLastGroup ? '└── ' : '├── ', heading), branches);
    tree.append(group);
  }
  return tree;
}
