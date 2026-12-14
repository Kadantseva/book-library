const idParameterSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
} as const;

export const catalogQuerySchema = {
  type: 'object', additionalProperties: false,
  properties: {
    q: { type: 'string', maxLength: 120 },
    genreId: { type: 'string', format: 'uuid' },
    page: { type: 'integer', minimum: 1, maximum: 100000 },
    pageSize: { type: 'integer', minimum: 1, maximum: 48 },
  },
} as const;

export const libraryQuerySchema = {
  type: 'object', additionalProperties: false,
  properties: {
    q: { type: 'string', maxLength: 120 },
    genreId: { type: 'string', format: 'uuid' },
    status: { type: 'string', enum: ['want_to_read', 'reading', 'read'] },
    page: { type: 'integer', minimum: 1, maximum: 100000 },
    pageSize: { type: 'integer', minimum: 1, maximum: 48 },
  },
} as const;

export const authorParamsSchema = idParameterSchema;
export const genreParamsSchema = idParameterSchema;
export const bookParamsSchema = idParameterSchema;

export const authorInputSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 160, pattern: '\\S' },
    biography: { type: ['string', 'null'], maxLength: 5000 },
  },
} as const;

export const genreInputSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['name'],
  properties: {
    name: { type: 'string', minLength: 1, maxLength: 100, pattern: '\\S' },
    slug: { type: 'string', minLength: 1, maxLength: 120, pattern: '\\S' },
  },
} as const;

export const bookInputSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'authorIds', 'genreIds'],
  properties: {
    title: { type: 'string', minLength: 1, maxLength: 300, pattern: '\\S' },
    description: { type: ['string', 'null'], maxLength: 10000 },
    isbn: { type: ['string', 'null'], maxLength: 20 },
    publicationYear: { type: ['integer', 'null'], minimum: 1, maximum: 9999 },
    coverUrl: { type: ['string', 'null'], format: 'uri', maxLength: 2048 },
    authorIds: { type: 'array', maxItems: 30, uniqueItems: true, items: { type: 'string', format: 'uuid' } },
    genreIds: { type: 'array', maxItems: 30, uniqueItems: true, items: { type: 'string', format: 'uuid' } },
  },
} as const;

export const authorResponseSchema = {
  type: 'object', additionalProperties: false, required: ['id', 'name', 'biography'],
  properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, biography: { type: ['string', 'null'] } },
} as const;
export const authorsResponseSchema = { type: 'array', items: authorResponseSchema } as const;

export const genreResponseSchema = {
  type: 'object', additionalProperties: false, required: ['id', 'name', 'slug'],
  properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' }, slug: { type: 'string' } },
} as const;
export const genresResponseSchema = { type: 'array', items: genreResponseSchema } as const;

export const bookResponseSchema = {
  type: 'object', additionalProperties: false,
  required: ['id', 'title', 'description', 'isbn', 'publicationYear', 'coverUrl', 'authors', 'genres'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    title: { type: 'string' },
    description: { type: ['string', 'null'] },
    isbn: { type: ['string', 'null'] },
    publicationYear: { type: ['integer', 'null'] },
    coverUrl: { type: ['string', 'null'] },
    authors: { type: 'array', maxItems: 30, items: { type: 'object', required: ['id', 'name'], properties: { id: { type: 'string', format: 'uuid' }, name: { type: 'string' } } } },
    genres: { type: 'array', maxItems: 30, items: genreResponseSchema },
  },
} as const;
export const booksResponseSchema = { type: 'array', items: bookResponseSchema } as const;

export const paginatedBooksResponseSchema = {
  type: 'object', additionalProperties: false, required: ['items', 'total', 'page', 'pageSize'],
  properties: {
    items: { type: 'array', items: bookResponseSchema },
    total: { type: 'integer', minimum: 0 },
    page: { type: 'integer', minimum: 1 },
    pageSize: { type: 'integer', minimum: 1 },
  },
} as const;

export const readingStatusSchema = { type: 'string', enum: ['want_to_read', 'reading', 'read'] } as const;
export const addReadingEntrySchema = {
  type: 'object', additionalProperties: false, required: ['bookId'],
  properties: { bookId: { type: 'string', format: 'uuid' }, status: readingStatusSchema },
} as const;
export const updateReadingEntrySchema = {
  type: 'object', additionalProperties: false, required: ['status'],
  properties: {
    status: readingStatusSchema,
    startedAt: { type: ['string', 'null'], format: 'date' },
    completedAt: { type: ['string', 'null'], format: 'date' },
  },
} as const;

export const readingEntryResponseSchema = {
  type: 'object', additionalProperties: false,
  required: ['id', 'status', 'startedAt', 'completedAt', 'book'],
  properties: {
    id: { type: 'string', format: 'uuid' },
    status: readingStatusSchema,
    startedAt: { type: ['string', 'null'], format: 'date' },
    completedAt: { type: ['string', 'null'], format: 'date' },
    book: bookResponseSchema,
  },
} as const;
export const paginatedReadingEntriesResponseSchema = {
  type: 'object', additionalProperties: false, required: ['items', 'total', 'page', 'pageSize'],
  properties: {
    items: { type: 'array', items: readingEntryResponseSchema },
    total: { type: 'integer', minimum: 0 },
    page: { type: 'integer', minimum: 1 },
    pageSize: { type: 'integer', minimum: 1 },
  },
} as const;
