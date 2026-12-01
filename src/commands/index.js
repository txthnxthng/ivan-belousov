import { getContent } from '../core/content.js';
import { startDemo } from '../artworks/demo.js';

const pages = [
  ['новости', 'освещение событий в художественной практике', 'news', 'news.md'],
  ['инфо', 'основная информация', 'statement', 'statement.md'],
  ['cv', 'резюме', 'cv', 'cv.md'],
  ['каталог', 'коммерческое предложение', 'catalog', 'catalog.md'],
  ['adam', '', 'music/adam', 'music/adam.md'],
  ['tx th nxthng', '', 'music/tx-th-nxthng', 'music/tx-th-nxthng.md'],
];

const installationCommands = new Map([
  ['the-bridge', 'мост'],
  ['non-zero-sum-game', 'игра с ненулевой суммой'],
]);

export const routeCommands = new Map([
  ...pages.map(([name, , route]) => [route, name]),
  ...Array.from(installationCommands, ([id, name]) => [`project/${id}`, name]),
]);

const projectGroups = [
  {
    title: 'инсталляции',
    entries: [
      { name: 'мост', year: 2026 },
      { name: 'игра с ненулевой суммой', year: 2025 },
      { name: 'свидетельство кого-то', year: 2024, pending: true },
      { name: 'рампы', year: 2024, pending: true },
      { name: 'праксиноскоп', year: 2023, pending: true },
    ],
  },
  {
    title: 'перформансы',
    entries: [
      { name: 'иллюзия тишины', year: 2023, pending: true },
      { name: 'хорошо темперированный синт', year: 2023, pending: true },
    ],
  },
  {
    title: 'веб',
    entries: [
      { name: 'тот самый парень без камеры', year: 2023, pending: true },
      { name: 'демо', year: 2026 },
    ],
  },
  {
    title: 'музыка',
    entries: [
      { name: 'tx th nxthng', year: 2022 },
      { name: 'adam', year: 2024 },
      { name: 'дрейф', pending: true },
    ],
  },
];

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

function projectTree() {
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
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'terminal-command';
      control.dataset.command = name;
      control.textContent = name;
      label.append(control);
      if (year) label.append(` (${year})`);

      const indent = isLastGroup ? '    ' : '│   ';
      const branch = index === entries.length - 1 ? '└── ' : '├── ';
      row.append(treeLine(indent + branch, label));
      branches.append(row);
    }
    group.append(treeLine(isLastGroup ? '└── ' : '├── ', heading), branches);
    tree.append(group);
  }
  return tree.outerHTML;
}

const publicCommands = ['новости', 'инфо', 'cv', 'проекты', 'каталог', 'очистить'];

export function registerCommands(registry, site) {
  registry.register('команды', 'список команд', ({ output, signal }) => {
    const commands = new Map(registry.entries().map((entry) => [entry.name, entry]));
    return output.commands(publicCommands.map((name) => commands.get(name)), signal);
  });

  for (const [command, description, route, file] of pages) {
    registry.register(command, description, async ({ output, signal }) => {
      const doc = getContent('ru').documents.find(({ path }) => path === file);
      if (!doc) return output.text('Страница пока недоступна.', signal);
      site.navigate(route);
      await output.markdown(doc.body, signal);
    });
  }

  registry.register('проекты', 'портфолио и документация', ({ output, signal }) =>
    output.markdown(projectTree(), signal),
  );

  for (const { entries } of projectGroups) {
    for (const { name, pending } of entries) {
      if (pending) {
        registry.register(name, '', ({ output, signal }) =>
          output.markdown(`# ${name}\n\nДокументация готовится.`, signal),
        );
      }
    }
  }

  for (const [id, command] of installationCommands) {
    registry.register(command, '', async ({ output, signal }) => {
      const project = getContent('ru').project(id);
      if (!project) return output.text('Проект пока не найден.', signal);
      site.navigate(`project/${id}`);
      await output.markdown(project.body, signal);
    });
  }

  registry.register('очистить', 'очищает командную строку', async () => {
    site.clear();
    site.navigate('');
  });

  registry.register('демо', '', async () => site.startArtwork(startDemo));
}
