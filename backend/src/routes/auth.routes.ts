import type { FastifyPluginAsync } from 'fastify';
import { authResponseSchema, loginBodySchema, publicUserSchema, registerBodySchema } from '../schemas/auth.schema.js';
import { authenticateUser, findPublicUserById, registerUser } from '../services/auth.service.js';
import type { AuthResponse, LoginInput, PublicUser, RegisterInput } from '../types/api.js';
import { HttpError } from '../types/http-error.js';

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: RegisterInput; Reply: AuthResponse }>('/api/auth/register', {
    schema: { body: registerBodySchema, response: { 201: authResponseSchema } },
  }, async (request, reply) => {
    const user = await registerUser(request.body);
    const token = await reply.jwtSign({ sub: user.id });
    return reply.code(201).send({ token, user });
  });

  app.post<{ Body: LoginInput; Reply: AuthResponse }>('/api/auth/login', {
    schema: { body: loginBodySchema, response: { 200: authResponseSchema } },
  }, async (request, reply) => {
    const user = await authenticateUser(request.body);
    const token = await reply.jwtSign({ sub: user.id });
    return reply.code(200).send({ token, user });
  });

  app.get<{ Reply: PublicUser }>('/api/auth/me', {
    preHandler: app.authenticate,
    schema: { response: { 200: publicUserSchema } },
  }, async (request) => {
    const user = await findPublicUserById(request.user.sub);
    if (!user) {
      throw new HttpError(401, 'UNAUTHORIZED', 'Пользователь токена больше не существует.');
    }
    return user;
  });
};
