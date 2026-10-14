import {
  UnauthorizedException,
  ValidationPipe,
  type INestApplication,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import { EditorialController } from '../editorial/editorial.controller';
import { EditorialService } from '../editorial/editorial.service';

jest.mock('../../prisma/db', () => ({ db: {} }));

describe('Authenticated HTTP boundary', () => {
  let app: INestApplication;
  const author = {
    id: 'fictional-writer',
    email: 'writer@example.com',
    role: 'CONTRIBUTOR',
  };
  const createDraft = jest.fn().mockResolvedValue({ id: 'fictional-draft' });
  const reviewQueue = jest.fn().mockResolvedValue([]);
  const logout = jest.fn().mockResolvedValue(undefined);

  beforeAll(async () => {
    process.env.PUBLIC_ORIGIN = 'https://portal.example.com';
    process.env.GOOGLE_REDIRECT_URI =
      'https://portal.example.com/api/auth/google/callback';
    process.env.GOOGLE_WORKSPACE_DOMAIN = 'example.com';
    process.env.GOOGLE_CLIENT_ID = 'fictional-client';
    process.env.GOOGLE_CLIENT_SECRET = 'fictional-secret';
    const module = await Test.createTestingModule({
      controllers: [AuthController, EditorialController],
      providers: [
        AuthGuard,
        {
          provide: AuthService,
          useValue: {
            actor: async (token: string) => {
              if (!['writer', 'editor', 'admin'].includes(token))
                throw new UnauthorizedException();
              return {
                ...author,
                role:
                  token === 'writer'
                    ? 'CONTRIBUTOR'
                    : token === 'editor'
                      ? 'EDITOR'
                      : 'ADMIN',
              };
            },
            logout,
            callback: async () => ({
              token: 'fictional-session',
              expiresAt: new Date(Date.now() + 60000),
              returnTo: '/portal',
            }),
          },
        },
        { provide: EditorialService, useValue: { createDraft, reviewQueue } },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(cookieParser());
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app.close();
  });
  beforeEach(() => {
    createDraft.mockClear();
  });

  it('returns 401 for anonymous callers', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/editorial/review-queue')
      .expect(401);
  });

  it('returns only the verified identity with no-store caching', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/me')
      .set('Cookie', '__Host-dawn-session=writer')
      .expect(200);
    expect(response.body).toEqual(author);
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('denies contributors the review queue while permitting editors and admins', async () => {
    await request(app.getHttpServer())
      .get('/editorial/review-queue')
      .set('Cookie', '__Host-dawn-session=writer')
      .expect(403);
    for (const token of ['editor', 'admin']) {
      await request(app.getHttpServer())
        .get('/editorial/review-queue')
        .set('Cookie', `__Host-dawn-session=${token}`)
        .expect(200);
    }
  });

  it('rejects forged actor fields instead of treating them as permissions', async () => {
    await request(app.getHttpServer())
      .post('/editorial/articles')
      .set('Cookie', '__Host-dawn-session=writer')
      .set('Origin', process.env.PUBLIC_ORIGIN!)
      .send({
        type: 'ARTICLE',
        title: 'Fictional article',
        slug: 'fictional-article',
        summary: 'A fictional summary for a synthetic test.',
        category: 'Education',
        articleBody: ['Fictional educational content.'],
        authorId: 'another-user',
        role: 'ADMIN',
      })
      .expect(400);
    expect(createDraft).not.toHaveBeenCalled();
  });

  it('passes the authenticated actor to validated article creation', async () => {
    await request(app.getHttpServer())
      .post('/editorial/articles')
      .set('Cookie', '__Host-dawn-session=writer')
      .set('Origin', process.env.PUBLIC_ORIGIN!)
      .send({
        type: 'ARTICLE',
        title: 'Fictional article',
        slug: 'fictional-article',
        summary: 'A fictional summary for a synthetic test.',
        category: 'Education',
        articleBody: ['Fictional educational content.'],
      })
      .expect(201);
    expect(createDraft).toHaveBeenCalledWith(
      author,
      expect.objectContaining({ type: 'ARTICLE' }),
    );
  });

  it('denies cross-origin and non-JSON writes', async () => {
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', '__Host-dawn-session=writer')
      .set('Origin', 'https://evil.example')
      .send({})
      .expect(403);
    await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', '__Host-dawn-session=writer')
      .set('Origin', process.env.PUBLIC_ORIGIN!)
      .type('form')
      .send({})
      .expect(403);
  });

  it('sets secure host-only cookies and clears correlation before redirecting', async () => {
    const response = await request(app.getHttpServer())
      .get('/auth/google/callback?state=fictional')
      .expect(302);
    const cookies = response.headers['set-cookie'] as unknown as string[];
    expect(cookies).toEqual(
      expect.arrayContaining([
        expect.stringContaining('__Host-dawn-login='),
        expect.stringContaining('__Host-dawn-session=fictional-session'),
      ]),
    );
    for (const cookie of cookies) {
      expect(cookie).toContain('Secure');
      expect(cookie).toContain('HttpOnly');
      expect(cookie).toContain('SameSite=Lax');
      expect(cookie).not.toContain('Domain=');
    }
    expect(response.headers.location).toBe('/portal');
  });

  it('revokes the server session and clears the cookie at logout', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/logout')
      .set('Cookie', '__Host-dawn-session=writer')
      .set('Origin', process.env.PUBLIC_ORIGIN!)
      .send({})
      .expect(201);
    expect(logout).toHaveBeenCalledWith('writer');
    expect(response.headers['set-cookie'][0]).toContain(
      '__Host-dawn-session=;',
    );
  });
});
