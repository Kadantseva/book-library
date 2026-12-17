import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FastifyPluginAsync } from 'fastify';
import { readConfig } from '../config/env.js';
import { bookResponseSchema, bookParamsSchema } from '../schemas/catalog.schema.js';
import { setBookCover } from '../services/catalog.service.js';
import type { Book } from '../types/catalog.js';
import { HttpError } from '../types/http-error.js';

const maxCoverBytes = 5 * 1024 * 1024;
const managedCoverPattern = /^\/uploads\/[0-9a-f-]{36}\.(?:jpg|png|webp)$/i;

function identifyImage(buffer: Buffer): { extension: 'jpg' | 'png' | 'webp'; mimeType: string } | null {
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return { extension: 'png', mimeType: 'image/png' };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { extension: 'jpg', mimeType: 'image/jpeg' };
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { extension: 'webp', mimeType: 'image/webp' };
  }
  return null;
}

async function removePreviousCover(uploadDir: string, coverUrl: string | null): Promise<void> {
  if (!coverUrl || !managedCoverPattern.test(coverUrl)) return;
  const filename = coverUrl.slice('/uploads/'.length);
  await unlink(join(uploadDir, filename)).catch(() => undefined);
}

export const coverRoutes: FastifyPluginAsync = async (app) => {
  const { uploadDir } = readConfig();
  app.post<{ Params: { id: string }; Reply: Book }>('/api/books/:id/cover', {
    preHandler: app.authenticate,
    schema: { params: bookParamsSchema, response: { 200: bookResponseSchema } },
  }, async (request, reply) => {
    const file = await request.file();
    if (!file) throw new HttpError(400, 'COVER_REQUIRED', 'Прикрепите файл изображения обложки.');

    let buffer: Buffer;
    try {
      buffer = await file.toBuffer();
    } catch {
      throw new HttpError(413, 'COVER_TOO_LARGE', 'Размер обложки не должен превышать 5 МБ.');
    }
    if (buffer.length > maxCoverBytes) {
      throw new HttpError(413, 'COVER_TOO_LARGE', 'Размер обложки не должен превышать 5 МБ.');
    }

    const image = identifyImage(buffer);
    if (!image || image.mimeType !== file.mimetype) {
      throw new HttpError(400, 'INVALID_COVER', 'Поддерживаются только файлы PNG, JPEG и WebP.');
    }

    const filename = `${randomUUID()}.${image.extension}`;
    const path = join(uploadDir, filename);
    const coverUrl = `/uploads/${filename}`;
    await writeFile(path, buffer, { flag: 'wx' });
    try {
      const { book, previousCoverUrl } = await setBookCover(request.params.id, coverUrl);
      await removePreviousCover(uploadDir, previousCoverUrl);
      return reply.code(200).send(book);
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  });
};
