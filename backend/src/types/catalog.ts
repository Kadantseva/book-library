export interface AuthorInput {
  name: string;
  biography?: string | null;
}

export interface GenreInput {
  name: string;
  slug?: string;
}

export interface BookInput {
  title: string;
  description?: string | null;
  isbn?: string | null;
  publicationYear?: number | null;
  coverUrl?: string | null;
  authorIds: string[];
  genreIds: string[];
}

export interface Author {
  id: string;
  name: string;
  biography: string | null;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Book {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  publicationYear: number | null;
  coverUrl: string | null;
  authors: Array<Pick<Author, 'id' | 'name'>>;
  genres: Genre[];
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CatalogQuery {
  q?: string;
  genreId?: string;
  page: number;
  pageSize: number;
}

export type ReadingStatus = 'want_to_read' | 'reading' | 'read';

export interface LibraryQuery extends CatalogQuery {
  status?: ReadingStatus;
}

export interface AddReadingEntryInput {
  bookId: string;
  status?: ReadingStatus;
}

export interface UpdateReadingEntryInput {
  status: ReadingStatus;
  startedAt?: string | null;
  completedAt?: string | null;
}

export interface ReadingEntry {
  id: string;
  status: ReadingStatus;
  startedAt: string | null;
  completedAt: string | null;
  book: Book;
}
