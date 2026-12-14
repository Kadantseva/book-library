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
