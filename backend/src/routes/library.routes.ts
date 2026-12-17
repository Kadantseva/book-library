import type { FastifyPluginAsync } from 'fastify';
import {
  addReadingEntrySchema,
  libraryQuerySchema,
  paginatedReadingEntriesResponseSchema,
  readingStatsResponseSchema,
  readingEntryResponseSchema,
  updateReadingEntrySchema,
} from '../schemas/catalog.schema.js';
import {
  addBookToLibrary,
  getLibraryEntry,
  listLibraryEntries,
  removeLibraryEntry,
  updateLibraryEntry,
} from '../services/library.service.js';
import { getReadingStats } from '../services/stats.service.js';
import type {
  AddReadingEntryInput,
  LibraryQuery,
  PageResult,
  ReadingEntry,
  ReadingStats,
  UpdateReadingEntryInput,
} from '../types/catalog.js';

const entryParamsSchema = {
  type: 'object', required: ['entryId'],
  properties: { entryId: { type: 'string', format: 'uuid' } },
} as const;

function parsePage(value: number | undefined, defaultValue: number): number {
  return value ?? defaultValue;
}

export const libraryRoutes: FastifyPluginAsync = async (app) => {
  app.get<{ Reply: ReadingStats }>('/api/library/stats', {
    preHandler: app.authenticate,
    schema: { response: { 200: readingStatsResponseSchema } },
  }, async (request) => getReadingStats(request.user.sub));

  app.get<{ Querystring: Partial<LibraryQuery>; Reply: PageResult<ReadingEntry> }>('/api/library', {
    preHandler: app.authenticate,
    schema: { querystring: libraryQuerySchema, response: { 200: paginatedReadingEntriesResponseSchema } },
  }, async (request) => listLibraryEntries(request.user.sub, {
    q: request.query.q,
    genreId: request.query.genreId,
    status: request.query.status,
    page: parsePage(request.query.page, 1),
    pageSize: parsePage(request.query.pageSize, 12),
  }));

  app.get<{ Params: { entryId: string }; Reply: ReadingEntry }>('/api/library/:entryId', {
    preHandler: app.authenticate,
    schema: { params: entryParamsSchema, response: { 200: readingEntryResponseSchema } },
  }, async (request) => getLibraryEntry(request.user.sub, request.params.entryId));

  app.post<{ Body: AddReadingEntryInput; Reply: ReadingEntry }>('/api/library', {
    preHandler: app.authenticate,
    schema: { body: addReadingEntrySchema, response: { 201: readingEntryResponseSchema } },
  }, async (request, reply) => reply.code(201).send(await addBookToLibrary(request.user.sub, request.body)));

  app.put<{ Params: { entryId: string }; Body: UpdateReadingEntryInput; Reply: ReadingEntry }>('/api/library/:entryId', {
    preHandler: app.authenticate,
    schema: { params: entryParamsSchema, body: updateReadingEntrySchema, response: { 200: readingEntryResponseSchema } },
  }, async (request) => updateLibraryEntry(request.user.sub, request.params.entryId, request.body));

  app.delete<{ Params: { entryId: string } }>('/api/library/:entryId', {
    preHandler: app.authenticate,
    schema: { params: entryParamsSchema },
  }, async (request, reply) => {
    await removeLibraryEntry(request.user.sub, request.params.entryId);
    return reply.code(204).send();
  });
};
