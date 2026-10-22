import { ConflictException, ForbiddenException } from '@nestjs/common';
import { Temporal } from 'temporal-polyfill';
import {
  assertPendingInvitation,
  googleIdentity,
  normalizedEmail,
} from './auth-policy';
import { InvitationsService } from './invitations.service';
import { db } from '../../prisma/db';

jest.mock('../../prisma/db', () => ({
  db: { transaction: jest.fn(), orm: { public: {} } },
}));

describe('Invitation identity policy', () => {
  it('requires a verified Google subject and normalizes only casing and whitespace', () => {
    expect(
      googleIdentity({
        sub: 'google-sub',
        email: ' Writer+News@Example.com ',
        email_verified: true,
      }),
    ).toMatchObject({
      authUserId: 'google-sub',
      email: 'writer+news@example.com',
    });
    expect(normalizedEmail(' A.B@example.com ')).toBe('a.b@example.com');
    for (const claims of [
      {},
      { sub: 'subject', email: 'x@example.com', email_verified: false },
    ]) {
      expect(() => googleIdentity(claims)).toThrow(ForbiddenException);
    }
  });

  it('rejects missing, expired, accepted and revoked invitations', () => {
    const now = Temporal.Now.instant();
    const pending = {
      expiresAt: now.add({ hours: 1 }),
      acceptedAt: null,
      revokedAt: null,
    };
    expect(() => assertPendingInvitation(pending)).not.toThrow();
    for (const invitation of [
      null,
      { ...pending, expiresAt: now },
      { ...pending, acceptedAt: now },
      { ...pending, revokedAt: now },
    ]) {
      expect(() => assertPendingInvitation(invitation)).toThrow(
        ForbiddenException,
      );
    }
  });
});

describe('Invitation lifecycle', () => {
  const service = new InvitationsService();
  let previous: Record<string, unknown> | null;
  const create = jest.fn();
  const update = jest.fn();
  const revokeSessions = jest.fn();
  const audit = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    previous = null;
    process.env.PUBLIC_ORIGIN = 'https://portal.example.com';
    process.env.GOOGLE_REDIRECT_URI =
      'https://portal.example.com/api/auth/google/callback';
    process.env.GOOGLE_WORKSPACE_DOMAIN = 'example.com';
    process.env.GOOGLE_CLIENT_ID = 'client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'client-secret';
    create.mockImplementation(async (input: object) => ({
      id: 'invite-id',
      ...input,
    }));
    const orm = {
      public: {
        ContributorInvitation: {
          all: async () => (previous ? [previous] : []),
          where: () => ({
            forNoKeyUpdate: () => ({ first: async () => previous }),
            update,
          }),
          create,
        },
        AuthSession: { where: () => ({ update: revokeSessions }) },
        AuditLog: { create: audit },
      },
    };
    Object.assign(db, { orm });
    jest
      .mocked(db.transaction)
      .mockImplementation(async (callback) => callback({ orm } as never));
  });

  it('returns a link once but stores only its hash with a seven-day expiry', async () => {
    const result = await service.create(
      'admin-id',
      ' Writer@External.example ',
    );
    const token = result.link.split('#invite=')[1];
    expect(token).toHaveLength(43);
    const calls = create.mock.calls as unknown as [
      {
        tokenHash: string;
        expiresAt: Temporal.Instant;
      },
    ][];
    const stored = calls[0][0];
    expect(stored.tokenHash).not.toBe(token);
    expect(stored.tokenHash).toHaveLength(64);
    expect(
      Math.round((stored.expiresAt.epochMilliseconds - Date.now()) / 3600000),
    ).toBe(168);
    expect(result.email).toBe('writer@external.example');
    previous = { ...result, ...stored, acceptedAt: null, revokedAt: null };
    const listed = await service.list();
    expect(listed[0]).not.toHaveProperty('link');
    expect(listed[0]).not.toHaveProperty('tokenHash');
    await expect(
      service.create('admin-id', 'writer@external.example'),
    ).rejects.toThrow(ConflictException);
  });

  it('reissues expired invitations with a new token and clears old acceptance fields', async () => {
    previous = {
      id: 'invite-id',
      email: 'writer@external.example',
      tokenHash: 'old-hash',
      expiresAt: Temporal.Instant.fromEpochMilliseconds(0),
      acceptedAt: null,
      revokedAt: null,
    };
    await service.create('admin-id', 'writer@external.example');
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        acceptedAt: null,
        acceptedUserId: null,
      }),
    );
    expect(revokeSessions).toHaveBeenCalledWith(
      expect.objectContaining({ revokedAt: expect.anything() as unknown }),
    );
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ tokenHash: expect.any(String) as unknown }),
    );
    expect(create).not.toHaveBeenCalled();
  });

  it('revokes accepted grants and their sessions without deleting the account', async () => {
    previous = {
      id: 'invite-id',
      acceptedUserId: 'writer-id',
      acceptedAt: Temporal.Now.instant(),
      revokedAt: null,
    };
    await expect(service.revoke('admin-id', 'invite-id')).resolves.toEqual({
      revoked: true,
    });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({ revokedAt: expect.anything() as unknown }),
    );
    expect(revokeSessions).toHaveBeenCalledWith(
      expect.objectContaining({ revokedAt: expect.anything() as unknown }),
    );
    expect(audit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'INVITATION_REVOKED' }),
    );
  });
});
