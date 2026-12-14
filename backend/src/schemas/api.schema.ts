export const apiErrorSchema = {
  type: 'object',
  required: ['error'],
  properties: {
    error: {
      type: 'object',
      required: ['code', 'message'],
      properties: {
        code: { type: 'string' },
        message: { type: 'string' },
      },
    },
  },
} as const;

export const healthResponseSchema = {
  type: 'object',
  required: ['status', 'service', 'checkedAt'],
  properties: {
    status: { type: 'string', const: 'ok' },
    service: { type: 'string', const: 'book-library-api' },
    checkedAt: { type: 'string', format: 'date-time' },
  },
} as const;
