import {
  ForeignKeyIntegrityConstraintViolationError,
  sql,
  UniqueIntegrityConstraintViolationError,
} from 'slonik';
import { z } from 'zod';
import { getPool } from '../db/pool.js';
import type { Author, AuthorInput, Book, BookInput, CatalogQuery, Genre, GenreInput, PageResult } from '../types/catalog.js';
import { HttpError } from '../types/http-error.js';

const idSchema = z.object({ id: z.string().uuid() });
const authorRowSchema = z.object({ id: z.string().uuid(), name: z.string(), biography: z.string().nullable() });
const genreRowSchema = z.object({ id: z.string().uuid(), name: z.string(), slug: z.string() });
const bookRowSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  isbn: z.string().nullable(),
  publication_year: z.number().int().nullable(),
  cover_url: z.string().nullable(),
  pdf_url: z.string().nullable(),
});
const bookAuthorRowSchema = z.object({ book_id: z.string().uuid(), id: z.string().uuid(), name: z.string() });
const bookGenreRowSchema = z.object({ book_id: z.string().uuid(), id: z.string().uuid(), name: z.string(), slug: z.string() });
const countSchema = z.object({ total: z.number().int().nonnegative() });

export type BookDatabaseRow = z.infer<typeof bookRowSchema>;

function mapIntegrityError(error: unknown): never {
  if (error instanceof UniqueIntegrityConstraintViolationError) {
    throw new HttpError(409, 'DUPLICATE_VALUE', 'Запись с такими уникальными данными уже существует.');
  }
  if (error instanceof ForeignKeyIntegrityConstraintViolationError) {
    throw new HttpError(409, 'REFERENCE_CONFLICT', 'Запись связана с другими данными и не может быть удалена.');
  }
  throw error;
}

function makeSlug(value: string): string {
  return value.trim().toLocaleLowerCase('ru').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

export async function listAuthors(): Promise<Author[]> {
  const pool = await getPool();
  return [...await pool.any(sql.type(authorRowSchema)`
    SELECT id, name, biography FROM authors ORDER BY lower(name), id
  `)];
}

export async function getAuthorById(id: string): Promise<Author> {
  const pool = await getPool();
  const author = await pool.maybeOne(sql.type(authorRowSchema)`
    SELECT id, name, biography FROM authors WHERE id = ${id}::uuid
  `);
  if (!author) throw new HttpError(404, 'AUTHOR_NOT_FOUND', 'Автор не найден.');
  return author;
}

export async function createAuthor(input: AuthorInput): Promise<Author> {
  const pool = await getPool();
  try {
    return await pool.one(sql.type(authorRowSchema)`
      INSERT INTO authors (name, biography)
      VALUES (${input.name.trim()}, ${input.biography?.trim() || null})
      RETURNING id, name, biography
    `);
  } catch (error) {
    return mapIntegrityError(error);
  }
}

export async function updateAuthor(id: string, input: AuthorInput): Promise<Author> {
  const pool = await getPool();
  const author = await pool.maybeOne(sql.type(authorRowSchema)`
    UPDATE authors SET name = ${input.name.trim()}, biography = ${input.biography?.trim() || null}, updated_at = now()
    WHERE id = ${id}::uuid
    RETURNING id, name, biography
  `);
  if (!author) throw new HttpError(404, 'AUTHOR_NOT_FOUND', 'Автор не найден.');
  return author;
}

export async function deleteAuthor(id: string): Promise<void> {
  const pool = await getPool();
  try {
    const deleted = await pool.maybeOne(sql.type(idSchema)`DELETE FROM authors WHERE id = ${id}::uuid RETURNING id`);
    if (!deleted) throw new HttpError(404, 'AUTHOR_NOT_FOUND', 'Автор не найден.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapIntegrityError(error);
  }
}

export async function listGenres(): Promise<Genre[]> {
  const pool = await getPool();
  return [...await pool.any(sql.type(genreRowSchema)`SELECT id, name, slug FROM genres ORDER BY lower(name), id`)];
}

export async function getGenreById(id: string): Promise<Genre> {
  const pool = await getPool();
  const genre = await pool.maybeOne(sql.type(genreRowSchema)`SELECT id, name, slug FROM genres WHERE id = ${id}::uuid`);
  if (!genre) throw new HttpError(404, 'GENRE_NOT_FOUND', 'Жанр не найден.');
  return genre;
}

export async function createGenre(input: GenreInput): Promise<Genre> {
  const pool = await getPool();
  const name = input.name.trim();
  const slug = input.slug?.trim().toLocaleLowerCase('ru') || makeSlug(name);
  if (!slug) throw new HttpError(400, 'INVALID_SLUG', 'Не удалось создать адресный идентификатор жанра.');
  try {
    return await pool.one(sql.type(genreRowSchema)`
      INSERT INTO genres (name, slug) VALUES (${name}, ${slug}) RETURNING id, name, slug
    `);
  } catch (error) {
    return mapIntegrityError(error);
  }
}

export async function updateGenre(id: string, input: GenreInput): Promise<Genre> {
  const pool = await getPool();
  const name = input.name.trim();
  const slug = input.slug?.trim().toLocaleLowerCase('ru') || makeSlug(name);
  if (!slug) throw new HttpError(400, 'INVALID_SLUG', 'Не удалось создать адресный идентификатор жанра.');
  try {
    const genre = await pool.maybeOne(sql.type(genreRowSchema)`
      UPDATE genres SET name = ${name}, slug = ${slug}, updated_at = now()
      WHERE id = ${id}::uuid
      RETURNING id, name, slug
    `);
    if (!genre) throw new HttpError(404, 'GENRE_NOT_FOUND', 'Жанр не найден.');
    return genre;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapIntegrityError(error);
  }
}

export async function deleteGenre(id: string): Promise<void> {
  const pool = await getPool();
  try {
    const deleted = await pool.maybeOne(sql.type(idSchema)`DELETE FROM genres WHERE id = ${id}::uuid RETURNING id`);
    if (!deleted) throw new HttpError(404, 'GENRE_NOT_FOUND', 'Жанр не найден.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapIntegrityError(error);
  }
}

async function assertRelationsExist(input: Pick<BookInput, 'authorIds' | 'genreIds'>): Promise<void> {
  const pool = await getPool();
  if (input.authorIds.length > 0) {
    const authors = await pool.any(sql.type(idSchema)`SELECT id FROM authors WHERE id = ANY(${sql.array(input.authorIds, 'uuid')})`);
    if (authors.length !== input.authorIds.length) {
      throw new HttpError(400, 'UNKNOWN_AUTHOR', 'Один или несколько авторов не найдены.');
    }
  }
  if (input.genreIds.length > 0) {
    const genres = await pool.any(sql.type(idSchema)`SELECT id FROM genres WHERE id = ANY(${sql.array(input.genreIds, 'uuid')})`);
    if (genres.length !== input.genreIds.length) {
      throw new HttpError(400, 'UNKNOWN_GENRE', 'Один или несколько жанров не найдены.');
    }
  }
}

export async function attachBookRelations(bookRows: readonly BookDatabaseRow[]): Promise<Book[]> {
  if (bookRows.length === 0) return [];
  const pool = await getPool();
  const bookIds = bookRows.map((book) => book.id);
  const authors = await pool.any(sql.type(bookAuthorRowSchema)`
    SELECT ba.book_id, a.id, a.name
    FROM book_authors ba JOIN authors a ON a.id = ba.author_id
    WHERE ba.book_id = ANY(${sql.array(bookIds, 'uuid')})
    ORDER BY lower(a.name), a.id
  `);
  const genres = await pool.any(sql.type(bookGenreRowSchema)`
    SELECT bg.book_id, g.id, g.name, g.slug
    FROM book_genres bg JOIN genres g ON g.id = bg.genre_id
    WHERE bg.book_id = ANY(${sql.array(bookIds, 'uuid')})
    ORDER BY lower(g.name), g.id
  `);

  return bookRows.map((book) => ({
    id: book.id,
    title: book.title,
    description: book.description,
    isbn: book.isbn,
    publicationYear: book.publication_year,
    coverUrl: book.cover_url,
    pdfUrl: book.pdf_url,
    authors: authors.filter((author) => author.book_id === book.id).map(({ id, name }) => ({ id, name })),
    genres: genres.filter((genre) => genre.book_id === book.id).map(({ book_id: _bookId, ...genre }) => genre),
  }));
}

export async function listBooks(query: CatalogQuery): Promise<PageResult<Book>> {
  const pool = await getPool();
  const search = query.q?.trim() ? `%${query.q.trim()}%` : null;
  const genreId = query.genreId ?? null;
  const offset = (query.page - 1) * query.pageSize;
  const order = {
    title_asc: sql.fragment`lower(b.title) ASC, b.id`,
    title_desc: sql.fragment`lower(b.title) DESC, b.id`,
    year_asc: sql.fragment`b.publication_year ASC NULLS LAST, lower(b.title), b.id`,
    year_desc: sql.fragment`b.publication_year DESC NULLS LAST, lower(b.title), b.id`,
  }[query.sort ?? 'title_asc'];
  const filters = sql.fragment`
    (${search}::text IS NULL OR b.title ILIKE ${search} OR EXISTS (
      SELECT 1 FROM book_authors ba JOIN authors a ON a.id = ba.author_id
      WHERE ba.book_id = b.id AND a.name ILIKE ${search}
    ))
    AND (${genreId}::uuid IS NULL OR EXISTS (
      SELECT 1 FROM book_genres bg WHERE bg.book_id = b.id AND bg.genre_id = ${genreId}::uuid
    ))
  `;
  const { total } = await pool.one(sql.type(countSchema)`SELECT count(*)::int AS total FROM books b WHERE ${filters}`);
  const books = await pool.any(sql.type(bookRowSchema)`
    SELECT b.id, b.title, b.description, b.isbn, b.publication_year, b.cover_url, b.pdf_url
    FROM books b WHERE ${filters}
    ORDER BY ${order}
    LIMIT ${query.pageSize} OFFSET ${offset}
  `);
  return {
    items: await attachBookRelations(books),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getBookById(id: string): Promise<Book> {
  const pool = await getPool();
  const book = await pool.maybeOne(sql.type(bookRowSchema)`
    SELECT id, title, description, isbn, publication_year, cover_url, pdf_url FROM books WHERE id = ${id}::uuid
  `);
  if (!book) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
  const [result] = await attachBookRelations([book]);
  if (!result) throw new HttpError(500, 'INTERNAL_ERROR', 'Не удалось загрузить книгу.');
  return result;
}

export async function setBookCover(id: string, coverUrl: string): Promise<{ book: Book; previousCoverUrl: string | null }> {
  const pool = await getPool();
  const update = await pool.transaction(async (transaction) => {
    const current = await transaction.maybeOne(sql.type(z.object({ cover_url: z.string().nullable() }))`
      SELECT cover_url FROM books WHERE id = ${id}::uuid FOR UPDATE
    `);
    if (!current) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
    await transaction.query(sql.type(idSchema)`
      UPDATE books SET cover_url = ${coverUrl}, updated_at = now() WHERE id = ${id}::uuid RETURNING id
    `);
    return current.cover_url;
  });
  return { book: await getBookById(id), previousCoverUrl: update };
}

export async function setBookPdf(id: string, pdfUrl: string): Promise<{ book: Book; previousPdfUrl: string | null }> {
  const pool = await getPool();
  const previousPdfUrl = await pool.transaction(async (transaction) => {
    const current = await transaction.maybeOne(sql.type(z.object({ pdf_url: z.string().nullable() }))`
      SELECT pdf_url FROM books WHERE id = ${id}::uuid FOR UPDATE
    `);
    if (!current) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
    await transaction.query(sql.type(idSchema)`
      UPDATE books SET pdf_url = ${pdfUrl}, updated_at = now() WHERE id = ${id}::uuid RETURNING id
    `);
    return current.pdf_url;
  });
  return { book: await getBookById(id), previousPdfUrl };
}

export async function createBook(input: BookInput): Promise<Book> {
  await assertRelationsExist(input);
  const pool = await getPool();
  const book = await pool.transaction(async (transaction) => {
    const created = await transaction.one(sql.type(bookRowSchema)`
      INSERT INTO books (title, description, isbn, publication_year, cover_url)
      VALUES (
        ${input.title.trim()}, ${input.description?.trim() || null}, ${input.isbn?.trim() || null},
        ${input.publicationYear ?? null}, ${input.coverUrl?.trim() || null}
      )
      RETURNING id, title, description, isbn, publication_year, cover_url, pdf_url
    `);
    for (const authorId of input.authorIds) {
      await transaction.query(sql.type(idSchema)`INSERT INTO book_authors (book_id, author_id) VALUES (${created.id}::uuid, ${authorId}::uuid) RETURNING book_id AS id`);
    }
    for (const genreId of input.genreIds) {
      await transaction.query(sql.type(idSchema)`INSERT INTO book_genres (book_id, genre_id) VALUES (${created.id}::uuid, ${genreId}::uuid) RETURNING book_id AS id`);
    }
    return created;
  }).catch(mapIntegrityError);
  return getBookById(book.id);
}

export async function updateBook(id: string, input: BookInput): Promise<Book> {
  await assertRelationsExist(input);
  const pool = await getPool();
  await pool.transaction(async (transaction) => {
    const updated = await transaction.maybeOne(sql.type(idSchema)`
      UPDATE books SET title = ${input.title.trim()}, description = ${input.description?.trim() || null},
        isbn = ${input.isbn?.trim() || null}, publication_year = ${input.publicationYear ?? null},
        cover_url = ${input.coverUrl?.trim() || null}, updated_at = now()
      WHERE id = ${id}::uuid RETURNING id
    `);
    if (!updated) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
    await transaction.query(sql.type(idSchema)`DELETE FROM book_authors WHERE book_id = ${id}::uuid RETURNING book_id AS id`);
    await transaction.query(sql.type(idSchema)`DELETE FROM book_genres WHERE book_id = ${id}::uuid RETURNING book_id AS id`);
    for (const authorId of input.authorIds) {
      await transaction.query(sql.type(idSchema)`INSERT INTO book_authors (book_id, author_id) VALUES (${id}::uuid, ${authorId}::uuid) RETURNING book_id AS id`);
    }
    for (const genreId of input.genreIds) {
      await transaction.query(sql.type(idSchema)`INSERT INTO book_genres (book_id, genre_id) VALUES (${id}::uuid, ${genreId}::uuid) RETURNING book_id AS id`);
    }
  }).catch((error: unknown) => {
    if (error instanceof HttpError) throw error;
    return mapIntegrityError(error);
  });
  return getBookById(id);
}

export async function deleteBook(id: string): Promise<void> {
  const pool = await getPool();
  try {
    const deleted = await pool.maybeOne(sql.type(idSchema)`DELETE FROM books WHERE id = ${id}::uuid RETURNING id`);
    if (!deleted) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapIntegrityError(error);
  }
}
