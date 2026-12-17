# Книжная полка

Приложение для ведения списка прочитанных книг. Frontend и backend запускаются отдельно; PostgreSQL устанавливается и запускается локально.

## Требования

- Node.js 22 или новее и npm.
- PostgreSQL 15 или новее, запущенный на локальном компьютере.

## Настройка базы данных

1. Создайте в PostgreSQL базу данных `book_library` (например, `createdb book_library`).
2. Скопируйте `.env.example` в `.env` в корне проекта, укажите параметры подключения в `DATABASE_URL` и замените `JWT_SECRET` случайной строкой не короче 32 байт. Секрет можно создать командой `node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"`.
3. Установите зависимости командой `npm install`.
4. Примените схему командой `npm run db:migrate`.

Миграции находятся в `backend/migrations`. Для отката последней миграции используйте `npm run db:rollback`.

## Запуск

- `npm run dev:backend` — API на `http://127.0.0.1:3000`.
- `npm run dev:frontend` — Vite на `http://127.0.0.1:5173`.
- `npm run dev` — запуск frontend и backend одновременно.

## Запуск через Docker Compose

Compose поднимает PostgreSQL, backend и Vite frontend. Перед первым запуском скопируйте `.env.example` в `.env` и замените `JWT_SECRET` случайным значением. Указанный `POSTGRES_PASSWORD` в примере предназначен только для локальной разработки; используйте URL-безопасные символы, если меняете его.

```bash
docker compose up --build
```

Миграции выполняются контейнером `migrate` перед запуском API. Приложение откроется на `http://localhost:5173`; API доступен на `http://localhost:3000`, PostgreSQL — на `localhost:5432`. Данные PostgreSQL сохраняются в томе `book_library_data`.

Остановить контейнеры можно командой `docker compose down` или `npm run compose:down`.

Проверка API: `GET http://127.0.0.1:3000/api/health`.

Регистрация и вход доступны через `POST /api/auth/register` и `POST /api/auth/login`. Закрытый endpoint `GET /api/auth/me` требует заголовок `Authorization: Bearer <token>`.

## Интерфейс

- `/` — главная страница.
- `/catalog` — общий каталог.
- `/register` и `/login` — управляемые формы регистрации и входа.
- `/library` — личная библиотека, доступная после входа.
- `/profile` — профиль текущего пользователя.

Frontend обращается к API через RTK Query. Токен хранится в `sessionStorage` и автоматически добавляется к защищённым запросам; при ответе `401` локальная сессия очищается.

## Каталог API

Чтение каталога доступно без входа: `GET /api/books`, `GET /api/authors`, `GET /api/genres` и соответствующие маршруты `/:id`. Каталог книг принимает фильтры `q` (название или автор), `genreId`, `page` и `pageSize`.

Изменение каталога требует JWT: `POST`, `PUT` и `DELETE` для `/api/books`, `/api/authors` и `/api/genres`. Книга хранит связи с авторами и жанрами через `book_authors` и `book_genres`. При создании или обновлении книги передавайте `authorIds` и `genreIds`; ответы книги содержат связанные объекты авторов и жанров.

Личная библиотека требует JWT: `GET` и `POST /api/library`, `GET`, `PUT` и `DELETE /api/library/:entryId`. Фильтры: `q`, `genreId`, `status`, `page` и `pageSize`. Владельца записи backend всегда берёт из проверенного JWT; переданный клиентом ID пользователя не используется. Статусы: `want_to_read`, `reading`, `read`. Перевод в «Читаю» или «Прочитано» автоматически задаёт дату начала; у прочитанной книги также появляется дата завершения.

Удаление книги, используемой в чьей-либо библиотеке, запрещено ограничением внешнего ключа, чтобы не удалить чужие записи о чтении.

## Структура backend

- `backend/src/routes` — HTTP-маршруты Fastify.
- `backend/src/services` — логика предметных операций.
- `backend/src/schemas` — JSON Schema для проверки и описания ответов API.
- `backend/src/types` — общие типы ответов API.
- `backend/src/db` — подключение и жизненный цикл пула Slonik.
- `backend/src/config` — проверка настроек приложения.
