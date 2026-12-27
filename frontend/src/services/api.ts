import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { authLoggedOut } from '../features/auth/authSlice';

export interface HealthResponse {
  status: 'ok';
  service: string;
  checkedAt: string;
}

export interface PublicUser {
  id: string;
  email: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export interface RegisterInput {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface Genre {
  id: string;
  name: string;
  slug: string;
}

export interface Author {
  id: string;
  name: string;
  biography: string | null;
}

export interface Book {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  publicationYear: number | null;
  coverUrl: string | null;
  pdfUrl: string | null;
  authors: Array<{ id: string; name: string }>;
  genres: Genre[];
}

export type ReadingStatus = 'want_to_read' | 'reading' | 'read';

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export type CatalogSort = 'title_asc' | 'title_desc' | 'year_asc' | 'year_desc';

export interface BookQuery {
  q?: string;
  genreId?: string;
  sort?: CatalogSort;
  page: number;
  pageSize: number;
}

export interface LibraryQuery extends BookQuery {
  status?: ReadingStatus;
  rating?: number;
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

type StateWithAuth = { auth: { token: string | null } };

const rawBaseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as StateWithAuth).auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

export const api = createApi({
  reducerPath: 'api',
  baseQuery: async (args, apiContext, extraOptions) => {
    const result = await rawBaseQuery(args, apiContext, extraOptions);
    if (result.error?.status === 401) apiContext.dispatch(authLoggedOut());
    return result;
  },
  tagTypes: ['Me', 'Books', 'Genres', 'Authors', 'Library'],
  endpoints: (builder) => ({
    getHealth: builder.query<HealthResponse, void>({ query: () => '/health' }),
    register: builder.mutation<AuthResponse, RegisterInput>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
    }),
    login: builder.mutation<AuthResponse, LoginInput>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
    }),
    getMe: builder.query<PublicUser, void>({
      query: () => '/auth/me',
      providesTags: ['Me'],
    }),
    getBooks: builder.query<PageResult<Book>, BookQuery>({
      query: (params) => ({ url: '/books', params }),
      providesTags: ['Books'],
    }),
    getGenres: builder.query<Genre[], void>({
      query: () => '/genres',
      providesTags: ['Genres'],
    }),
    getAuthors: builder.query<Author[], void>({
      query: () => '/authors',
      providesTags: ['Authors'],
    }),
    createAuthor: builder.mutation<Author, { name: string }>({
      query: (body) => ({ url: '/authors', method: 'POST', body }),
      invalidatesTags: ['Authors'],
    }),
    createGenre: builder.mutation<Genre, { name: string; slug: string }>({
      query: (body) => ({ url: '/genres', method: 'POST', body }),
      invalidatesTags: ['Genres'],
    }),
    createBook: builder.mutation<Book, {
      title: string;
      description?: string | null;
      publicationYear?: number | null;
      authorIds: string[];
      genreIds: string[];
    }>({
      query: (body) => ({ url: '/books', method: 'POST', body }),
      invalidatesTags: ['Books'],
    }),
    getLibrary: builder.query<PageResult<ReadingEntry>, LibraryQuery>({
      query: (params) => ({ url: '/library', params }),
      providesTags: ['Library'],
    }),
    getLibraryEntry: builder.query<ReadingEntry, string>({
      query: (entryId) => `/library/${entryId}`,
      providesTags: ['Library'],
    }),
    getReadingStats: builder.query<ReadingStats, void>({
      query: () => '/library/stats',
      providesTags: ['Library'],
    }),
    addBookToLibrary: builder.mutation<ReadingEntry, { bookId: string; status?: ReadingStatus }>({
      query: (body) => ({ url: '/library', method: 'POST', body }),
      invalidatesTags: ['Library'],
    }),
    updateLibraryEntry: builder.mutation<ReadingEntry, {
      entryId: string;
      status: ReadingStatus;
      startedAt?: string | null;
      completedAt?: string | null;
      rating?: number | null;
      review?: string | null;
      currentPage?: number;
    }>({
      query: ({ entryId, ...body }) => ({ url: `/library/${entryId}`, method: 'PUT', body }),
      invalidatesTags: ['Library'],
    }),
    removeLibraryEntry: builder.mutation<void, string>({
      query: (entryId) => ({ url: `/library/${entryId}`, method: 'DELETE' }),
      invalidatesTags: ['Library'],
    }),
    uploadBookCover: builder.mutation<Book, { bookId: string; file: File }>({
      query: ({ bookId, file }) => {
        const body = new FormData();
        body.append('cover', file);
        return { url: `/books/${bookId}/cover`, method: 'POST', body };
      },
      invalidatesTags: ['Books', 'Library'],
    }),
    uploadBookPdf: builder.mutation<Book, { bookId: string; file: File }>({
      query: ({ bookId, file }) => {
        const body = new FormData();
        body.append('file', file);
        return { url: `/books/${bookId}/pdf`, method: 'POST', body };
      },
      invalidatesTags: ['Books', 'Library'],
    }),
  }),
});

export const {
  useGetHealthQuery,
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useGetBooksQuery,
  useLazyGetBooksQuery,
  useGetGenresQuery,
  useGetAuthorsQuery,
  useGetLibraryQuery,
  useGetLibraryEntryQuery,
  useGetReadingStatsQuery,
  useAddBookToLibraryMutation,
  useUpdateLibraryEntryMutation,
  useRemoveLibraryEntryMutation,
  useUploadBookCoverMutation,
  useUploadBookPdfMutation,
  useCreateAuthorMutation,
  useCreateGenreMutation,
  useCreateBookMutation,
} = api;
