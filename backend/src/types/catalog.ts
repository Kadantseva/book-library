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
  pdfUrl?: string | null;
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
  pdfUrl: string | null;
  authors: Array<Pick<Author, 'id' | 'name'>>;
  genres: Genre[];
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type CatalogSort = 'title_asc' | 'title_desc' | 'year_asc' | 'year_desc';

export interface CatalogQuery {
  q?: string;
  genreId?: string;
  sort?: CatalogSort;
  page: number;
  pageSize: number;
}

export type ReadingStatus = 'want_to_read' | 'reading' | 'read';

export interface LibraryQuery extends CatalogQuery {
  status?: ReadingStatus;
  rating?: number;
}

export interface AddReadingEntryInput {
  bookId: string;
  status?: ReadingStatus;
}

export interface UpdateReadingEntryInput {
  status: ReadingStatus;
  startedAt?: string | null;
  completedAt?: string | null;
  rating?: number | null;
  review?: string | null;
  currentPage?: number;
}

export interface ReadingEntry {
  id: string;
  status: ReadingStatus;
  startedAt: string | null;
  completedAt: string | null;
  rating: number | null;
  review: string | null;
  currentPage: number;
  book: Book;
}

export interface ReadingStats {
  summary: {
    totalEntries: number;
    wantToRead: number;
    reading: number;
    read: number;
    averageRating: number;
  };
  completedByYear: Array<{ year: number; count: number }>;
  ratings: Array<{ rating: number; count: number }>;
}
