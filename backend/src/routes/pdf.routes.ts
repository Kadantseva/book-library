import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyPluginAsync } from 'fastify';
import { readConfig } from '../config/env.js';
import { bookParamsSchema, bookResponseSchema } from '../schemas/catalog.schema.js';
import { setBookPdf } from '../services/catalog.service.js';
import type { Book } from '../types/catalog.js';
import { HttpError } from '../types/http-error.js';

const maxPdfBytes = 50 * 1024 * 1024;
const managedPdfPattern = /^\/uploads\/[0-9a-f-]{36}\.pdf$/i;

export const pdfRoutes: FastifyPluginAsync = async (app) => {
  const { uploadDir } = readConfig();
  app.post<{ Params: { id: string }; Reply: Book }>('/api/books/:id/pdf', {
    preHandler: app.authenticate,
    schema: { params: bookParamsSchema, response: { 200: bookResponseSchema } },
  }, async (request, reply) => {
    const file = await request.file();
    if (!file) throw new HttpError(400, 'PDF_REQUIRED', 'Выберите PDF-файл книги.');

    let buffer: Buffer;
    try {
      buffer = await file.toBuffer();
    } catch {
      throw new HttpError(413, 'PDF_TOO_LARGE', 'Размер PDF не должен превышать 50 МБ.');
    }
    if (buffer.length > maxPdfBytes) {
      throw new HttpError(413, 'PDF_TOO_LARGE', 'Размер PDF не должен превышать 50 МБ.');
    }
    if (file.mimetype !== 'application/pdf' || buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      throw new HttpError(400, 'INVALID_PDF', 'Выберите корректный PDF-файл.');
    }

    const filename = `${randomUUID()}.pdf`;
    const path = join(uploadDir, filename);
    const pdfUrl = `/uploads/${filename}`;
    await writeFile(path, buffer, { flag: 'wx' });
    try {
      const { book, previousPdfUrl } = await setBookPdf(request.params.id, pdfUrl);
      if (previousPdfUrl && managedPdfPattern.test(previousPdfUrl)) {
        await unlink(join(uploadDir, previousPdfUrl.slice('/uploads/'.length))).catch(() => undefined);
      }
      return reply.code(200).send(book);
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  });
};
