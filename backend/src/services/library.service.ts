import {
  CheckIntegrityConstraintViolationError,
  ForeignKeyIntegrityConstraintViolationError,
  sql,
  UniqueIntegrityConstraintViolationError,
} from 'slonik';
import { z } from 'zod';
import { getPool } from '../db/pool.js';
import { attachBookRelations, type BookDatabaseRow } from './catalog.service.js';
import type {
  AddReadingEntryInput,
  LibraryQuery,
  PageResult,
  ReadingEntry,
  ReadingStatus,
  UpdateReadingEntryInput,
} from '../types/catalog.js';
import { HttpError } from '../types/http-error.js';

const readingStatusSchema = z.enum(['want_to_read', 'reading', 'read']);
const readingEntryRowSchema = z.object({
  id: z.string().uuid(),
  status: readingStatusSchema,
  started_at: z.string().nullable(),
  completed_at: z.string().nullable(),
  rating: z.number().int().min(1).max(5).nullable(),
  review: z.string().nullable(),
  current_page: z.number().int().min(1),
  book_id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  isbn: z.string().nullable(),
  publication_year: z.number().int().nullable(),
  cover_url: z.string().nullable(),
  pdf_url: z.string().nullable(),
});
const countSchema = z.object({ total: z.number().int().nonnegative() });
const idSchema = z.object({ id: z.string().uuid() });

function mapReadingError(error: unknown): never {
  if (error instanceof UniqueIntegrityConstraintViolationError) {
    throw new HttpError(409, 'BOOK_ALREADY_IN_LIBRARY', 'Эта книга уже есть в вашей библиотеке.');
  }
  if (error instanceof ForeignKeyIntegrityConstraintViolationError) {
    throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
  }
  if (error instanceof CheckIntegrityConstraintViolationError) {
    throw new HttpError(400, 'INVALID_READING_DATES', 'Дата завершения не может быть раньше даты начала.');
  }
  throw error;
}

function toBookRow(entry: z.infer<typeof readingEntryRowSchema>): BookDatabaseRow {
  return {
    id: entry.book_id,
    title: entry.title,
    description: entry.description,
    isbn: entry.isbn,
    publication_year: entry.publication_year,
    cover_url: entry.cover_url,
    pdf_url: entry.pdf_url,
  };
}

async function attachBooks(entries: readonly z.infer<typeof readingEntryRowSchema>[]): Promise<ReadingEntry[]> {
  const books = await attachBookRelations(entries.map(toBookRow));
  const bookById = new Map(books.map((book) => [book.id, book]));
  return entries.map((entry) => {
    const book = bookById.get(entry.book_id);
    if (!book) throw new HttpError(500, 'INTERNAL_ERROR', 'Не удалось загрузить книгу из библиотеки.');
    return {
      id: entry.id,
      status: entry.status,
      startedAt: entry.started_at,
      completedAt: entry.completed_at,
      rating: entry.rating,
      review: entry.review,
      currentPage: entry.current_page,
      book,
    };
  });
}

const libraryEntrySelect = sql.fragment`
  SELECT e.id, e.status,
    to_char(e.started_at, 'YYYY-MM-DD') AS started_at,
    to_char(e.completed_at, 'YYYY-MM-DD') AS completed_at,
    e.rating, e.review, e.current_page,
    b.id AS book_id, b.title, b.description, b.isbn,
    b.publication_year, b.cover_url, b.pdf_url
  FROM reading_entries e JOIN books b ON b.id = e.book_id
`;

export async function listLibraryEntries(userId: string, query: LibraryQuery): Promise<PageResult<ReadingEntry>> {
  const pool = await getPool();
  const search = query.q?.trim() ? `%${query.q.trim()}%` : null;
  const genreId = query.genreId ?? null;
  const status = query.status ?? null;
  const rating = query.rating ?? null;
  const offset = (query.page - 1) * query.pageSize;
  const filters = sql.fragment`
    e.user_id = ${userId}::uuid
    AND (${status}::text IS NULL OR e.status = ${status})
    AND (${rating}::smallint IS NULL OR e.rating >= ${rating})
    AND (${search}::text IS NULL OR b.title ILIKE ${search} OR EXISTS (
      SELECT 1 FROM book_authors ba JOIN authors a ON a.id = ba.author_id
      WHERE ba.book_id = b.id AND a.name ILIKE ${search}
    ))
    AND (${genreId}::uuid IS NULL OR EXISTS (
      SELECT 1 FROM book_genres bg WHERE bg.book_id = b.id AND bg.genre_id = ${genreId}::uuid
    ))
  `;

  const { total } = await pool.one(sql.type(countSchema)`
    SELECT count(*)::int AS total
    FROM reading_entries e JOIN books b ON b.id = e.book_id
    WHERE ${filters}
  `);
  const rows = await pool.any(sql.type(readingEntryRowSchema)`
    ${libraryEntrySelect}
    WHERE ${filters}
    ORDER BY e.updated_at DESC, e.id
    LIMIT ${query.pageSize} OFFSET ${offset}
  `);

  return {
    items: await attachBooks(rows),
    total,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export async function getLibraryEntry(userId: string, entryId: string): Promise<ReadingEntry> {
  const pool = await getPool();
  const [entry] = await pool.any(sql.type(readingEntryRowSchema)`
    ${libraryEntrySelect}
    WHERE e.user_id = ${userId}::uuid AND e.id = ${entryId}::uuid
  `);
  if (!entry) throw new HttpError(404, 'LIBRARY_ENTRY_NOT_FOUND', 'Запись в библиотеке не найдена.');
  const [result] = await attachBooks([entry]);
  if (!result) throw new HttpError(500, 'INTERNAL_ERROR', 'Не удалось загрузить запись библиотеки.');
  return result;
}

export async function addBookToLibrary(userId: string, input: AddReadingEntryInput): Promise<ReadingEntry> {
  const pool = await getPool();
  const status: ReadingStatus = input.status ?? 'want_to_read';
  let inserted: z.infer<typeof idSchema> | null;
  try {
    inserted = await pool.maybeOne(sql.type(idSchema)`
      INSERT INTO reading_entries (user_id, book_id, status, started_at, completed_at)
      VALUES (
        ${userId}::uuid, ${input.bookId}::uuid, ${status},
        CASE WHEN ${status} = 'want_to_read' THEN NULL ELSE CURRENT_DATE END,
        CASE WHEN ${status} = 'read' THEN CURRENT_DATE ELSE NULL END
      )
      RETURNING id
    `);
  } catch (error) {
    return mapReadingError(error);
  }
  if (!inserted) throw new HttpError(404, 'BOOK_NOT_FOUND', 'Книга не найдена.');
  return getLibraryEntry(userId, inserted.id);
}

export async function updateLibraryEntry(
  userId: string,
  entryId: string,
  input: UpdateReadingEntryInput,
): Promise<ReadingEntry> {
  const pool = await getPool();
  const shouldUpdateRating = input.rating !== undefined;
  const rating = input.rating ?? null;
  const shouldUpdateReview = input.review !== undefined;
  const review = input.review?.trim() || null;
  try {
    const updated = await pool.maybeOne(sql.type(idSchema)`
      UPDATE reading_entries
      SET status = ${input.status},
        started_at = CASE
          WHEN ${input.status} = 'want_to_read' THEN NULL
          WHEN ${input.startedAt ?? null}::date IS NOT NULL THEN ${input.startedAt ?? null}::date
          ELSE COALESCE(started_at, CURRENT_DATE)
        END,
        completed_at = CASE
          WHEN ${input.status} <> 'read' THEN NULL
          WHEN ${input.completedAt ?? null}::date IS NOT NULL THEN ${input.completedAt ?? null}::date
          ELSE COALESCE(completed_at, CURRENT_DATE)
        END,
        rating = CASE WHEN ${shouldUpdateRating} THEN ${rating}::smallint ELSE rating END,
        review = CASE WHEN ${shouldUpdateReview} THEN ${review}::text ELSE review END,
        current_page = CASE WHEN ${input.currentPage ?? null}::integer IS NOT NULL THEN ${input.currentPage ?? null}::integer ELSE current_page END,
        updated_at = now()
      WHERE id = ${entryId}::uuid AND user_id = ${userId}::uuid
      RETURNING id
    `);
    if (!updated) throw new HttpError(404, 'LIBRARY_ENTRY_NOT_FOUND', 'Запись в библиотеке не найдена.');
  } catch (error) {
    if (error instanceof HttpError) throw error;
    return mapReadingError(error);
  }
  return getLibraryEntry(userId, entryId);
}

export async function removeLibraryEntry(userId: string, entryId: string): Promise<void> {
  const pool = await getPool();
  const deleted = await pool.maybeOne(sql.type(idSchema)`
    DELETE FROM reading_entries WHERE id = ${entryId}::uuid AND user_id = ${userId}::uuid RETURNING id
  `);
  if (!deleted) throw new HttpError(404, 'LIBRARY_ENTRY_NOT_FOUND', 'Запись в библиотеке не найдена.');
}
