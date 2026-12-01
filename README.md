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

## Как редактировать содержание

Изменяйте Markdown-файлы в `src/content/ru/` и `src/content/en/`. Метаданные в YAML между строками `---` определяют `id`, заголовок, год и порядок проекта.

## Фото и видео

У каждого проекта есть папка `public/media/<id>/photos/`. Для страницы `инфо` используется `public/media/statement/photos/`, для `cv` — `public/media/cv/photos/`. Файлы `.gitkeep` сохраняют пустые папки в Git.

В Markdown проекта добавьте блок `::gallery`. Он показывает снимки в порядке строк. Подпись в квадратных скобках описывает фото для скринридеров.

```md
::gallery
![Приборная панель инсталляции «Мост»](media/the-bridge/photos/20260605-DSCF0118.jpg)
![Посетители у инсталляции в выставочном зале](media/the-bridge/photos/20260605-DSCF0122.jpg)
::endgallery
```

Отдельное изображение можно вставить обычной Markdown-строкой `![Описание](media/<id>/photos/файл.webp)`. Пути к файлам начинаются с `media/`.

Для YouTube-плеера добавьте отдельную строку с полной или короткой ссылкой.

```md
::youtube{url="https://www.youtube.com/watch?v=fbhamPj7zNo&t=1s"}
```

Порядок блоков в Markdown задаёт порядок в терминале. У «Моста» сначала идёт галерея, затем описание и плеер.

## Добавление команд

Откройте `src/commands/index.js`. Новая команда регистрируется через `registry.register('имя', 'описание', async ({ args, output, signal }) => {...})`. Используйте `output.text()` или `output.markdown()`.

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
