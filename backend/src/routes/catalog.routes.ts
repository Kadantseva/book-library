import type { FastifyPluginAsync } from 'fastify';
import {
  authorInputSchema,
  authorParamsSchema,
  authorResponseSchema,
  authorsResponseSchema,
  bookInputSchema,
  bookParamsSchema,
  bookResponseSchema,
  catalogQuerySchema,
  genreInputSchema,
  genreParamsSchema,
  genreResponseSchema,
  genresResponseSchema,
  paginatedBooksResponseSchema,
} from '../schemas/catalog.schema.js';
import {
  createAuthor,
  createBook,
  createGenre,
  deleteAuthor,
  deleteBook,
  deleteGenre,
  getAuthorById,
  getBookById,
  getGenreById,
  listAuthors,
  listBooks,
  listGenres,
  updateAuthor,
  updateBook,
  updateGenre,
} from '../services/catalog.service.js';
import type { Author, AuthorInput, Book, BookInput, CatalogQuery, Genre, GenreInput, PageResult } from '../types/catalog.js';

/** Public catalog reads and authenticated catalog writes. */
export const catalogRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Reply: Author[] }>('/api/authors', {
    schema: { response: { 200: authorsResponseSchema } },
  }, listAuthors);

  app.get<{ Params: { id: string }; Reply: Author }>('/api/authors/:id', {
    schema: { params: authorParamsSchema, response: { 200: authorResponseSchema } },
  }, async (request) => getAuthorById(request.params.id));

  app.post<{ Body: AuthorInput; Reply: Author }>('/api/authors', {
    preHandler: app.authenticate,
    schema: { body: authorInputSchema, response: { 201: authorResponseSchema } },
  }, async (request, reply) => reply.code(201).send(await createAuthor(request.body)));

  app.put<{ Params: { id: string }; Body: AuthorInput; Reply: Author }>('/api/authors/:id', {
    preHandler: app.authenticate,
    schema: { params: authorParamsSchema, body: authorInputSchema, response: { 200: authorResponseSchema } },
  }, async (request) => updateAuthor(request.params.id, request.body));

  app.delete<{ Params: { id: string } }>('/api/authors/:id', {
    preHandler: app.authenticate,
    schema: { params: authorParamsSchema },
  }, async (request, reply) => {
    await deleteAuthor(request.params.id);
    return reply.code(204).send();
  });

  app.get<{ Reply: Genre[] }>('/api/genres', {
    schema: { response: { 200: genresResponseSchema } },
  }, listGenres);

  app.get<{ Params: { id: string }; Reply: Genre }>('/api/genres/:id', {
    schema: { params: genreParamsSchema, response: { 200: genreResponseSchema } },
  }, async (request) => getGenreById(request.params.id));

  app.post<{ Body: GenreInput; Reply: Genre }>('/api/genres', {
    preHandler: app.authenticate,
    schema: { body: genreInputSchema, response: { 201: genreResponseSchema } },
  }, async (request, reply) => reply.code(201).send(await createGenre(request.body)));

  app.put<{ Params: { id: string }; Body: GenreInput; Reply: Genre }>('/api/genres/:id', {
    preHandler: app.authenticate,
    schema: { params: genreParamsSchema, body: genreInputSchema, response: { 200: genreResponseSchema } },
  }, async (request) => updateGenre(request.params.id, request.body));

  app.delete<{ Params: { id: string } }>('/api/genres/:id', {
    preHandler: app.authenticate,
    schema: { params: genreParamsSchema },
  }, async (request, reply) => {
    await deleteGenre(request.params.id);
    return reply.code(204).send();
  });

  app.get<{ Querystring: Partial<CatalogQuery>; Reply: PageResult<Book> }>('/api/books', {
    schema: { querystring: catalogQuerySchema, response: { 200: paginatedBooksResponseSchema } },
  }, async (request) => listBooks({
    q: request.query.q,
    genreId: request.query.genreId,
    sort: request.query.sort,
    page: request.query.page ?? 1,
    pageSize: request.query.pageSize ?? 12,
  }));

  app.get<{ Params: { id: string }; Reply: Book }>('/api/books/:id', {
    schema: { params: bookParamsSchema, response: { 200: bookResponseSchema } },
  }, async (request) => getBookById(request.params.id));

  app.post<{ Body: BookInput; Reply: Book }>('/api/books', {
    preHandler: app.authenticate,
    schema: { body: bookInputSchema, response: { 201: bookResponseSchema } },
  }, async (request, reply) => reply.code(201).send(await createBook(request.body)));

  app.put<{ Params: { id: string }; Body: BookInput; Reply: Book }>('/api/books/:id', {
    preHandler: app.authenticate,
    schema: { params: bookParamsSchema, body: bookInputSchema, response: { 200: bookResponseSchema } },
  }, async (request) => updateBook(request.params.id, request.body));

  app.delete<{ Params: { id: string } }>('/api/books/:id', {
    preHandler: app.authenticate,
    schema: { params: bookParamsSchema },
  }, async (request, reply) => {
    await deleteBook(request.params.id);
    return reply.code(204).send();
  });
};
