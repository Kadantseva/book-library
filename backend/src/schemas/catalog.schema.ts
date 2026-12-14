const idParameterSchema = {
  type: 'object',
  required: ['id'],
  properties: { id: { type: 'string', format: 'uuid' } },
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
