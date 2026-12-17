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

export interface Book {
  id: string;
  title: string;
  description: string | null;
  isbn: string | null;
  publicationYear: number | null;
  coverUrl: string | null;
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

export interface BookQuery {
  q?: string;
  genreId?: string;
  page: number;
  pageSize: number;
}

export interface LibraryQuery extends BookQuery {
  status?: ReadingStatus;
}

export interface ReadingEntry {
  id: string;
  status: ReadingStatus;
  startedAt: string | null;
  completedAt: string | null;
  book: Book;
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
  tagTypes: ['Me', 'Books', 'Genres', 'Library'],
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
    getLibrary: builder.query<PageResult<ReadingEntry>, LibraryQuery>({
      query: (params) => ({ url: '/library', params }),
      providesTags: ['Library'],
    }),
    addBookToLibrary: builder.mutation<ReadingEntry, { bookId: string; status?: ReadingStatus }>({
      query: (body) => ({ url: '/library', method: 'POST', body }),
      invalidatesTags: ['Library'],
    }),
    updateLibraryEntry: builder.mutation<ReadingEntry, { entryId: string; status: ReadingStatus }>({
      query: ({ entryId, status }) => ({ url: `/library/${entryId}`, method: 'PUT', body: { status } }),
      invalidatesTags: ['Library'],
    }),
    removeLibraryEntry: builder.mutation<void, string>({
      query: (entryId) => ({ url: `/library/${entryId}`, method: 'DELETE' }),
      invalidatesTags: ['Library'],
    }),
  }),
});

export const {
  useGetHealthQuery,
  useRegisterMutation,
  useLoginMutation,
  useGetMeQuery,
  useGetBooksQuery,
  useGetGenresQuery,
  useGetLibraryQuery,
  useAddBookToLibraryMutation,
  useUpdateLibraryEntryMutation,
  useRemoveLibraryEntryMutation,
} = api;
