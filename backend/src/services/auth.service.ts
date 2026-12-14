import bcrypt from 'bcrypt';
import { sql, UniqueIntegrityConstraintViolationError } from 'slonik';
import { z } from 'zod';
import { getPool } from '../db/pool.js';
import type { LoginInput, PublicUser, RegisterInput } from '../types/api.js';
import { HttpError } from '../types/http-error.js';

const saltRounds = 12;
const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string(),
  display_name: z.string(),
  password_hash: z.string(),
});
const publicUserSchema = userSchema.omit({ password_hash: true });
const idSchema = z.object({ id: z.string().uuid() });

function toPublicUser(user: z.infer<typeof publicUserSchema>): PublicUser {
  return { id: user.id, email: user.email, displayName: user.display_name };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function validatePasswordBytes(password: string): void {
  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Пароль не должен превышать 72 байта в UTF-8.');
  }
}

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  validatePasswordBytes(input.password);
  const email = normalizeEmail(input.email);
  const displayName = input.displayName.trim();
  const pool = await getPool();

  const existingUser = await pool.maybeOne(sql.type(idSchema)`
    SELECT id FROM users WHERE lower(email) = ${email}
  `);
  if (existingUser) {
    throw new HttpError(409, 'EMAIL_ALREADY_REGISTERED', 'Пользователь с такой почтой уже зарегистрирован.');
  }

  const passwordHash = await bcrypt.hash(input.password, saltRounds);
  try {
    const user = await pool.one(sql.type(userSchema)`
      INSERT INTO users (email, password_hash, display_name)
      VALUES (${email}, ${passwordHash}, ${displayName})
      RETURNING id, email, display_name, password_hash
    `);
    return toPublicUser(user);
  } catch (error) {
    if (error instanceof UniqueIntegrityConstraintViolationError) {
      throw new HttpError(409, 'EMAIL_ALREADY_REGISTERED', 'Пользователь с такой почтой уже зарегистрирован.');
    }
    throw error;
  }
}

export async function authenticateUser(input: LoginInput): Promise<PublicUser> {
  validatePasswordBytes(input.password);
  const pool = await getPool();
  const user = await pool.maybeOne(sql.type(userSchema)`
    SELECT id, email, display_name, password_hash
    FROM users
    WHERE lower(email) = ${normalizeEmail(input.email)}
  `);

  const passwordMatches = user ? await bcrypt.compare(input.password, user.password_hash) : false;
  if (!user || !passwordMatches) {
    throw new HttpError(401, 'INVALID_CREDENTIALS', 'Неверная почта или пароль.');
  }

  return toPublicUser(user);
}

export async function findPublicUserById(id: string): Promise<PublicUser | null> {
  const pool = await getPool();
  const user = await pool.maybeOne(sql.type(publicUserSchema)`
    SELECT id, email, display_name FROM users WHERE id = ${id}::uuid
  `);
  return user ? toPublicUser(user) : null;
}
