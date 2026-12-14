# Лабораторная работа № 6

Express.js + PostgreSQL + Sequelize. Справочник студентов группы 1233 из ЛР № 5.

Запуск: `docker compose up -d db`, `npm install`, `npm start`. Требуются Node.js 20+ и Docker Compose. Сервер: http://localhost:3000/users. Коллекцию из папки `postman` импортировать в Postman.

При использовании установленного PostgreSQL создайте базу `lab6`, задайте локальные параметры подключения через `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`. По умолчанию: `127.0.0.1:5432`, `lab6`, `postgres:postgres`. Пароль предназначен только для локального учебного стенда.

`npm test` — интеграционная проверка четырёх запросов при запущенной БД. ER-диаграмма: `docs/erd.mmd`. Для снимка в pgAdmin подключитесь к БД `lab6` и сгенерируйте ERD схемы public.
