import { createPool, sql } from 'slonik';
import { z } from 'zod';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL не задан. Сначала настройте .env.');

const authors = [
  { name: 'Фёдор Достоевский', biography: 'Русский писатель XIX века.' },
  { name: 'Михаил Булгаков', biography: 'Русский писатель и драматург.' },
  { name: 'Лев Толстой', biography: 'Русский писатель и мыслитель.' },
  { name: 'Александр Пушкин', biography: 'Русский поэт и прозаик.' },
  { name: 'Джордж Оруэлл', biography: 'Английский писатель и публицист.' },
  { name: 'Антуан де Сент-Экзюпери', biography: 'Французский писатель и лётчик.' },
  { name: 'Джоан Роулинг', biography: 'Британская писательница.' },
  { name: 'Фрэнк Герберт', biography: 'Американский писатель-фантаст.' },
  { name: 'Агата Кристи', biography: 'Английская писательница, автор детективов.' },
  { name: 'Дэниел Киз', biography: 'Американский писатель и преподаватель.' },
];

const genres = [
  ['Классическая проза', 'klassicheskaya-proza'],
  ['Фантастика', 'fantastika'],
  ['Исторический роман', 'istoricheskiy-roman'],
  ['Поэзия', 'poeziya'],
  ['Антиутопия', 'antiutopiya'],
  ['Сказка-притча', 'skazka-pritcha'],
  ['Приключения', 'priklyucheniya'],
  ['Научная фантастика', 'nauchnaya-fantastika'],
  ['Детектив', 'detektiv'],
  ['Драма', 'drama'],
] as const;

const books = [
  { title: 'Преступление и наказание', description: 'Роман о нравственном выборе, вине и искуплении.', year: 1866, author: 0, genre: 0 },
  { title: 'Мастер и Маргарита', description: 'Философский роман о любви, свободе и ответственности.', year: 1967, author: 1, genre: 1 },
  { title: 'Война и мир', description: 'Роман-эпопея о жизни нескольких семей на фоне исторических событий.', year: 1869, author: 2, genre: 2 },
  { title: 'Евгений Онегин', description: 'Роман в стихах о людях и обществе своей эпохи.', year: 1833, author: 3, genre: 3 },
  { title: '1984', description: 'Антиутопический роман о тотальном контроле и личной свободе.', year: 1949, author: 4, genre: 4 },
  { title: 'Маленький принц', description: 'Философская сказка о дружбе, ответственности и взрослении.', year: 1943, author: 5, genre: 5 },
  { title: 'Гарри Поттер и философский камень', description: 'Первая книга о юном волшебнике и его друзьях.', year: 1997, author: 6, genre: 6 },
  { title: 'Дюна', description: 'Научно-фантастический роман о власти, экологии и судьбе.', year: 1965, author: 7, genre: 7 },
  { title: 'Убийство в Восточном экспрессе', description: 'Детектив Эркюля Пуаро в поезде, остановленном снегом.', year: 1934, author: 8, genre: 8 },
  { title: 'Цветы для Элджернона', description: 'История Чарли Гордона и научного эксперимента, меняющего его жизнь.', year: 1966, author: 9, genre: 9 },
] as const;

const idSchema = z.object({ id: z.string().uuid() });
const pool = await createPool(databaseUrl);

try {
  const authorIds: string[] = [];
  for (const author of authors) {
    let existing = await pool.maybeOne(sql.type(idSchema)`SELECT id FROM authors WHERE lower(name) = lower(${author.name})`);
    if (!existing) existing = await pool.one(sql.type(idSchema)`INSERT INTO authors (name, biography) VALUES (${author.name}, ${author.biography}) RETURNING id`);
    authorIds.push(existing.id);
  }

  const genreIds: string[] = [];
  for (const [name, slug] of genres) {
    let existing = await pool.maybeOne(sql.type(idSchema)`SELECT id FROM genres WHERE slug = ${slug}`);
    if (!existing) existing = await pool.one(sql.type(idSchema)`INSERT INTO genres (name, slug) VALUES (${name}, ${slug}) RETURNING id`);
    genreIds.push(existing.id);
  }

  let createdCount = 0;
  for (const book of books) {
    const authorId = authorIds[book.author];
    const genreId = genreIds[book.genre];
    if (!authorId || !genreId) throw new Error(`Для книги «${book.title}» не найдены автор или жанр.`);
    let bookId = (await pool.maybeOne(sql.type(idSchema)`SELECT id FROM books WHERE lower(title) = lower(${book.title})`))?.id;
    if (!bookId) {
      const created = await pool.one(sql.type(idSchema)`
        INSERT INTO books (title, description, publication_year)
        VALUES (${book.title}, ${book.description}, ${book.year}) RETURNING id
      `);
      bookId = created.id;
      createdCount += 1;
    }
    await pool.query(sql.type(idSchema)`INSERT INTO book_authors (book_id, author_id) VALUES (${bookId}::uuid, ${authorId}::uuid) ON CONFLICT DO NOTHING RETURNING book_id AS id`);
    await pool.query(sql.type(idSchema)`INSERT INTO book_genres (book_id, genre_id) VALUES (${bookId}::uuid, ${genreId}::uuid) ON CONFLICT DO NOTHING RETURNING book_id AS id`);
  }
  console.log(`Примеры каталога готовы: добавлено новых книг — ${createdCount}, всего в наборе — ${books.length}.`);
} finally {
  await pool.end();
}
