# Ivan Terminal — стартовый проект

Минималистичный терминальный сайт на Vite и ванильном JavaScript. Белый фон, мигающий блочный курсор, Markdown-архив и модульные команды.

## Запуск

Установите Node.js 22+ и выполните в папке проекта:

```bash
npm install
npm run dev
```

Откройте адрес, который покажет Vite (обычно http://localhost:5173).

## Команды

`help`, `projects`, `open the-bridge`, `open non-zero-sum-game`, `statement`, `lang en`, `lang ru`, `run demo`, `clear`.

Стрелки ↑/↓ листают историю. Tab дополняет имя команды. Escape закрывает демо.

## Проекты и компоненты

Русские страницы проектов лежат в `src/content/ru/projects/`, а их медиа — в `public/media/projects/`. В обеих папках используются разделы `installations`, `performances`, `web` и `music`. Английские страницы используют те же разделы внутри `src/content/en/projects/` и могут ссылаться на общие медиа.

Для нового проекта создайте файл `<раздел>/<id>.md` и папку `<раздел>/<id>/photos/` в соответствующих каталогах. Русский файл добавляет работу в дерево `проекты`. В YAML укажите `id`, `title`, `year` и `order` внутри раздела. Если команда отличается от заголовка, укажите её в `command`. Страницы `инфо`, `cv`, `новости` и `каталог` находятся в корне `src/content/ru/`.

`src/core/` отвечает за регистрацию команд, вывод и печать текста. В `src/components/` находятся рендерер Markdown, дерево проектов, галерея, медиаплееры и элементы вывода команд. Генеративный рисунок демо находится в `src/artworks/`.

## Фото и видео

Фото проекта лежат в `public/media/projects/<раздел>/<id>/photos/`. Для страницы `инфо` используется `public/media/statement/photos/`, для `cv` — `public/media/cv/photos/`. Файлы `.gitkeep` сохраняют пустые папки в Git.

В Markdown проекта добавьте блок `::gallery`. Он показывает снимки в порядке строк. Подпись в квадратных скобках описывает фото для скринридеров.

```md
::gallery
![Приборная панель инсталляции «Мост»](media/projects/installations/the-bridge/photos/20260605-DSCF0118.jpg)
![Посетители у инсталляции в выставочном зале](media/projects/installations/the-bridge/photos/20260605-DSCF0122.jpg)
::endgallery
```

Отдельное изображение можно вставить обычной Markdown-строкой `![Описание](media/projects/<раздел>/<id>/photos/файл.webp)`. Пути к файлам начинаются с `media/`.

Для YouTube-плеера добавьте отдельную строку с полной или короткой ссылкой.

```md
::youtube{url="https://www.youtube.com/watch?v=fbhamPj7zNo&t=1s"}
```

Порядок блоков в Markdown задаёт порядок в терминале. У «Моста» сначала идёт галерея, затем описание и плеер.

## Добавление команд

Откройте `src/commands/index.js`. Новая команда регистрируется через `registry.register('имя', 'описание', async ({ args, output, signal }) => {...})`. Используйте `output.text()` для простого текста и `printMarkdown(output, body, signal)` из `src/components/markdown.js` для Markdown.

## Публикация

1. Создайте **пустой** репозиторий на GitHub.
2. Скопируйте проект и выполните:

```bash
git init
git add .
git commit -m "Initial terminal site"
git branch -M main
git remote add origin https://github.com/USERNAME/REPOSITORY.git
git push -u origin main
```

3. В репозитории откройте **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Вкладка **Actions** покажет сборку, а **Settings → Pages** — адрес сайта.

Vite настроен на `base: './'`, поэтому ресурсы работают и на `username.github.io/repository/`, и на собственном домене. Для навигации используем hash-адреса `#/project/<id>`, чтобы Github Pages не возвращал 404 при обновлении страницы.

## Дальше

Привести в порядок систему вывода, добавить потоковый рендеринг медиаблоков, улучшить отображение выделения текста и курсора при длинных командах, сделать мобильные тесты, подключить работы как модули.
