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

  registry.register('проекты', 'портфолио и документация', async ({ output, signal }) => {
    const installations = getContent('ru').projects
      .map(({ metadata }) => installationCommands.get(metadata.id))
      .filter(Boolean);
    const groups = [
      ['инсталляции', installations],
      ['веб', ['демо']],
      ['музыка', ['adam', 'tx th nxthng']],
    ];
    for (const [title, names] of groups) {
      if (signal.aborted) return;
      await output.markdown(`## ${title}`, signal);
      await output.commands(names.map((name) => ({ name })), signal);
    }
  });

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
