import { getContent } from '../content/index.js';
import { startDemo } from '../artworks/demo.js';
import { printChronicles } from '../artworks/ramps/chronicles.js';
import { printCommandList } from '../components/terminal/commands.js';
import { printMarkdown } from '../components/markdown.js';
import { createProjectTree } from '../components/projects/tree.js';

const pages = [
  ['новости', 'освещение событий в художественной практике', 'news', 'news.md'],
  ['инфо', 'основная информация', 'statement', 'statement.md'],
  ['cv', 'резюме', 'cv', 'cv.md'],
  ['каталог', 'коммерческое предложение', 'catalog', 'catalog.md'],
  ['контакт', 'почта и социальные сети', 'contact', 'contact.md'],
];

const sections = [
  ['installations', 'инсталляции'],
  ['performances', 'перформансы'],
  ['web', 'веб'],
  ['music', 'музыка'],
];

const content = getContent('ru');
const projectGroups = sections.map(([section, title]) => ({
  title,
  entries: content.projects
    .filter(({ path }) => path.startsWith(`projects/${section}/`))
    .sort((a, b) => (b.metadata.year ?? 0) - (a.metadata.year ?? 0))
    .map(({ metadata, body }) => ({
      name: metadata.command ?? metadata.title,
      year: metadata.year,
      route: `${section === 'music' ? 'music' : 'project'}/${metadata.id}`,
      artwork: metadata.artwork,
      body,
    })),
}));
const projects = projectGroups.flatMap(({ entries }) => entries);

export const routeCommands = new Map([
  ...pages.map(([name, , route]) => [route, name]),
  ...projects.filter(({ artwork }) => !artwork).map(({ name, route }) => [route, name]),
]);

const publicCommands = ['новости', 'инфо', 'cv', 'проекты', 'каталог', 'контакт', 'очистить'];

function withProjectYear(body, year) {
  const yearLine = `**Год:** ${year ?? 'не указан'}`;
  const text = body.trimStart();
  const title = text.match(/^(?:# |\*\*Название:\*\*)[^\r\n]+/)?.[0];
  if (!title) return [yearLine, text].filter(Boolean).join('\n\n');
  return [title, yearLine, text.slice(title.length).trimStart()].filter(Boolean).join('\n\n');
}

export function registerCommands(registry, site) {
  registry.register('команды', 'список команд', ({ output, signal }) => {
    site.hidePromptMenu();
    return printCommandList(output, menu, signal);
  });

  for (const [command, description, route, file] of pages) {
    registry.register(command, description, async ({ output, signal }) => {
      const doc = content.documents.find(({ path }) => path === file);
      if (!doc) return output.text('Страница пока недоступна.', signal);
      site.navigate(route);
      await printMarkdown(output, doc.body, signal);
    });
  }

  registry.register('проекты', 'портфолио и документация', ({ output, signal }) =>
    printMarkdown(output, createProjectTree(projectGroups).outerHTML, signal),
  );

  for (const { name, year, route, artwork, body } of projects) {
    registry.register(name, '', async ({ output, signal }) => {
      if (!artwork) site.navigate(route);
      await printMarkdown(output, withProjectYear(body, year), signal);
      if (artwork === 'demo' && !signal?.aborted) site.startArtwork(startDemo);
    });
  }

  registry.register('хроники', 'воспоминания из проекта «Рампы»', ({ output, signal }) =>
    printChronicles(output, site, content.project('ramps')?.body ?? '', signal),
  );

  registry.register('очистить', 'очищает командную строку', async () => {
    site.clear({ showHint: true });
    site.navigate('');
  });

  const commands = new Map(registry.entries().map((entry) => [entry.name, entry]));
  const menu = publicCommands.map((name) => commands.get(name));
  return menu;
}
