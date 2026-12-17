import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after, before } from 'node:test';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';

let app: FastifyInstance;
let uploadDir: string;

before(async () => {
  uploadDir = await mkdtemp(join(tmpdir(), 'book-library-test-'));
  process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256';
  process.env.UPLOAD_DIR = uploadDir;
  app = buildApp({ logger: false });
  await app.ready();
});

after(async () => {
  await app.close();
  await rm(uploadDir, { recursive: true, force: true });
});

test('health endpoint returns an OK response', async () => {
  const response = await app.inject({ method: 'GET', url: '/api/health' });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().status, 'ok');
});

test('library stats rejects a missing token with 401', async () => {
  const response = await app.inject({ method: 'GET', url: '/api/library/stats' });
  assert.equal(response.statusCode, 401);
  assert.equal(response.json().error.code, 'UNAUTHORIZED');
});

test('library rejects a malformed bearer token with 401', async () => {
  const response = await app.inject({
    method: 'GET',
    url: '/api/library',
    headers: { authorization: 'Bearer definitely-not-a-valid-jwt' },
  });
  assert.equal(response.statusCode, 401);
});

test('library rejects an expired bearer token with 401', async () => {
  const token = app.jwt.sign({ sub: '00000000-0000-4000-8000-000000000001' }, { expiresIn: -1 });
  const response = await app.inject({
    method: 'GET',
    url: '/api/library',
    headers: { authorization: `Bearer ${token}` },
  });
  assert.equal(response.statusCode, 401);
});

test('authenticated library update validates rating bounds', async () => {
  const token = app.jwt.sign({ sub: '00000000-0000-4000-8000-000000000001' });
  const response = await app.inject({
    method: 'PUT',
    url: '/api/library/00000000-0000-4000-8000-000000000002',
    headers: { authorization: `Bearer ${token}` },
    payload: { status: 'read', rating: 6 },
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, 'VALIDATION_ERROR');
});

test('authenticated library update validates saved PDF page numbers', async () => {
  const token = app.jwt.sign({ sub: '00000000-0000-4000-8000-000000000001' });
  const response = await app.inject({
    method: 'PUT',
    url: '/api/library/00000000-0000-4000-8000-000000000002',
    headers: { authorization: `Bearer ${token}` },
    payload: { status: 'reading', currentPage: 0 },
  });
  assert.equal(response.statusCode, 400);
  assert.equal(response.json().error.code, 'VALIDATION_ERROR');
});

test('cover upload rejects an unauthenticated request with 401', async () => {
  const response = await app.inject({ method: 'POST', url: '/api/books/00000000-0000-4000-8000-000000000001/cover' });
  assert.equal(response.statusCode, 401);
});

test('PDF upload rejects an unauthenticated request with 401', async () => {
  const response = await app.inject({ method: 'POST', url: '/api/books/00000000-0000-4000-8000-000000000001/pdf' });
  assert.equal(response.statusCode, 401);
});

test('uploaded PDF files are served from the uploads path with the PDF content type', async () => {
  await writeFile(join(uploadDir, 'reader-fixture.pdf'), '%PDF-1.4\nfixture');
  const response = await app.inject({ method: 'GET', url: '/uploads/reader-fixture.pdf' });
  assert.equal(response.statusCode, 200);
  assert.match(response.headers['content-type'] ?? '', /application\/pdf/);
  assert.match(response.body, /^%PDF-1\.4/);
});
