import {
  ForbiddenException,
  UnauthorizedException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../prisma/db';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';
import {
  assertSessionActive,
  hashToken,
  portalReturnPath,
  randomToken,
  workspaceIdentity,
} from './auth-policy';

jest.mock('../../prisma/db', () => ({
  db: { transaction: jest.fn(), orm: { public: {} } },
}));

describe('Workspace authentication', () => {
  const domain = 'dawn-analytics.com';
  const identity = {
    sub: 'fictional-google-subject',
    email: 'writer@example.com',
    email_verified: true,
    hd: domain,
  };
  const browser = 'fictional-browser-binding';
  const actor = {
    id: 'fictional-author',
    email: identity.email,
    role: 'CONTRIBUTOR' as const,
    disabledAt: null,
    workspaceVerified: false,
  };
  const url = new URL(
    'https://portal.example.com/api/auth/google/callback?state=fictional-state&code=fictional-code',
  );
  let service: AuthService;
  let login: Record<string, unknown>;
  let session: Record<string, unknown> | null;
  let storedUser: typeof actor | null;
  let grant: jest.Mock;
  let createUser: jest.Mock;
  let createSession: jest.Mock;
  let createAudit: jest.Mock;
  let invitation: Record<string, unknown> | null;

  beforeEach(() => {
    process.env.PUBLIC_ORIGIN = 'https://portal.example.com';
    process.env.GOOGLE_REDIRECT_URI = url.origin + url.pathname;
    process.env.GOOGLE_WORKSPACE_DOMAIN = domain;
    process.env.GOOGLE_CLIENT_ID = 'fictional-client';
    process.env.GOOGLE_CLIENT_SECRET = 'fictional-secret';
    login = {
      id: 'fictional-login',
      state: 'fictional-state',
      browserHash: hashToken(browser),
      nonce: 'fictional-nonce',
      verifier: 'fictional-verifier',
      returnTo: '/portal',
      expiresAt: Temporal.Now.instant().add({ seconds: 60 }),
      consumedAt: null,
    };
    storedUser = null;
    invitation = null;
    session = null;
    grant = jest.fn().mockResolvedValue({ claims: () => identity });
    createUser = jest.fn().mockImplementation((input: object) => {
      storedUser = { ...actor, ...input };
      return storedUser;
    });
    createSession = jest.fn().mockImplementation((input: object) => {
      session = { id: 'fictional-session', revokedAt: null, ...input };
      return session;
    });
    createAudit = jest.fn();
    const orm = {
      public: {
        OAuthLogin: {
          where: () => ({
            forNoKeyUpdate: () => ({ first: async () => login }),
            update: async (input: object) => Object.assign(login, input),
          }),
        },
        User: {
          where: () => ({ first: async () => storedUser }),
          create: createUser,
        },
        AuthSession: {
          create: createSession,
          where: () => ({
            first: async () => session,
            forNoKeyUpdate: () => ({ first: async () => session }),
            update: async (input: object) =>
              session && Object.assign(session, input),
          }),
        },
        AuditLog: { create: createAudit },
        ContributorInvitation: {
          where: () => ({
            first: async () => invitation,
            forNoKeyUpdate: () => ({ first: async () => invitation }),
            update: async (input: object) =>
              invitation && Object.assign(invitation, input),
          }),
        },
      },
    };
    Object.assign(db, { orm });
    jest
      .mocked(db.transaction)
      .mockImplementation(async (callback) => callback({ orm } as never));
    service = new AuthService();
    jest.spyOn(service as never, 'oidc').mockResolvedValue({
      client: { authorizationCodeGrant: grant },
      configuration: {},
    } as never);
  });

  it('accepts managed identities and rejects unmanaged or unverified accounts', () => {
    expect(workspaceIdentity(identity, domain).authUserId).toBe(identity.sub);
    for (const claims of [
      { ...identity, hd: undefined },
      { ...identity, hd: 'elsewhere.example' },
      { ...identity, email_verified: false },
    ]) {
      expect(() => workspaceIdentity(claims, domain)).toThrow(
        ForbiddenException,
      );
    }
  });

  it.each([
    '//evil.example',
    '/portal/../admin',
    '/portal?next=https://evil.example',
    '/portal\\evil',
    'https://evil.example',
  ])('rejects unsafe return path %s', (path) => {
    expect(portalReturnPath(path)).toBe('/portal');
  });

  it('stores hashed opaque sessions and provisions contributors without passwords', async () => {
    const result = await service.callback(url, browser);
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        authUserId: identity.sub,
        role: 'CONTRIBUTOR',
      }),
    );
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: hashToken(result.token),
        userId: actor.id,
      }),
    );
    expect(await service.actor(result.token)).toEqual({
      id: actor.id,
      email: actor.email,
      role: actor.role,
    });
    expect(grant).toHaveBeenCalledWith(
      expect.anything(),
      url,
      expect.objectContaining({
        expectedNonce: 'fictional-nonce',
        expectedState: 'fictional-state',
        pkceCodeVerifier: 'fictional-verifier',
        idTokenExpected: true,
      }),
    );
    expect(createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SIGNED_IN' }),
    );
  });

  it('rejects missing browser binding and callback replay before token exchange', async () => {
    await expect(service.callback(url, 'wrong-browser')).rejects.toThrow(
      UnauthorizedException,
    );
    expect(grant).not.toHaveBeenCalled();
    await service.callback(url, browser);
    await expect(service.callback(url, browser)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(grant).toHaveBeenCalledTimes(1);
  });

  function inviteExternal() {
    invitation = {
      id: 'invite-id',
      email: 'writer@external.example',
      tokenHash: 'bound-hash',
      acceptedAt: null,
      acceptedUserId: null,
      revokedAt: null,
      expiresAt: Temporal.Now.instant().add({ hours: 1 }),
    };
    login.invitationId = 'invite-id';
    login.invitationTokenHash = 'bound-hash';
    grant.mockResolvedValue({
      claims: () => ({
        ...identity,
        email: 'writer@external.example',
        hd: undefined,
      }),
    });
  }

  it('accepts an invited external Google account as contributor and supports returning sign-in', async () => {
    inviteExternal();
    const result = await service.callback(url, browser);
    expect(invitation).toMatchObject({
      acceptedUserId: actor.id,
    });
    expect(invitation).toHaveProperty('acceptedAt', expect.anything());
    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'CONTRIBUTOR' }),
    );
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceVerified: false,
        invitationId: 'invite-id',
      }),
    );
    await expect(service.actor(result.token)).resolves.toMatchObject({
      id: actor.id,
    });
    login.consumedAt = null;
    login.invitationId = null;
    await expect(service.callback(url, browser)).resolves.toHaveProperty(
      'token',
    );
    expect(createUser).toHaveBeenCalledTimes(1);
    invitation!.revokedAt = Temporal.Now.instant();
    await expect(service.actor(result.token)).rejects.toThrow(
      UnauthorizedException,
    );
    login.consumedAt = null;
    await expect(service.callback(url, browser)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it.each(['wrong-email', 'expired', 'revoked', 'reissued', 'accepted'])(
    'rejects %s invitations before provisioning',
    async (reason) => {
      inviteExternal();
      if (reason === 'wrong-email')
        invitation!.email = 'other@external.example';
      if (reason === 'expired')
        invitation!.expiresAt = Temporal.Instant.fromEpochMilliseconds(0);
      if (reason === 'revoked') invitation!.revokedAt = Temporal.Now.instant();
      if (reason === 'reissued') invitation!.tokenHash = 'replacement-hash';
      if (reason === 'accepted')
        invitation!.acceptedAt = Temporal.Now.instant();
      await expect(service.callback(url, browser)).rejects.toThrow(
        ForbiddenException,
      );
      expect(createUser).not.toHaveBeenCalled();
      expect(createSession).not.toHaveBeenCalled();
    },
  );

  it('does not authorize an uninvited external identity', async () => {
    grant.mockResolvedValue({ claims: () => ({ ...identity, hd: undefined }) });
    await expect(service.callback(url, browser)).rejects.toThrow(
      ForbiddenException,
    );
    expect(createUser).not.toHaveBeenCalled();
  });

  it('does not let a revoked external account become trusted through a later Workspace claim', async () => {
    inviteExternal();
    const result = await service.callback(url, browser);
    invitation!.revokedAt = Temporal.Now.instant();
    login.consumedAt = null;
    login.invitationId = null;
    login.invitationTokenHash = null;
    grant.mockResolvedValue({
      claims: () => ({
        ...identity,
        email: 'writer@external.example',
        hd: domain,
      }),
    });
    await expect(service.callback(url, browser)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.actor(result.token)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('keeps an invitation-bound session revocable even when the Google identity has the Workspace hosted-domain claim', async () => {
    inviteExternal();
    grant.mockResolvedValue({
      claims: () => ({
        ...identity,
        email: 'writer@external.example',
        hd: domain,
      }),
    });
    const result = await service.callback(url, browser);
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        workspaceVerified: false,
        invitationId: 'invite-id',
      }),
    );
    invitation!.revokedAt = Temporal.Now.instant();
    await expect(service.actor(result.token)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('rejects expired login transactions', async () => {
    login.expiresAt = Temporal.Instant.fromEpochMilliseconds(0);
    await expect(service.callback(url, browser)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(grant).not.toHaveBeenCalled();
  });

  it('does not provision when token validation fails', async () => {
    grant.mockRejectedValue(new Error('Invalid token signature or claims'));
    await expect(service.callback(url, browser)).rejects.toThrow();
    expect(createUser).not.toHaveBeenCalled();
    expect(createSession).not.toHaveBeenCalled();
  });

  it('revokes sessions on logout and rejects old cookies', async () => {
    const result = await service.callback(url, browser);
    await service.logout(result.token);
    await expect(service.actor(result.token)).rejects.toThrow(
      UnauthorizedException,
    );
    expect(createAudit).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SIGNED_OUT' }),
    );
  });

  it('rejects expired sessions and disabled accounts', () => {
    expect(() =>
      assertSessionActive(
        {
          expiresAt: Temporal.Instant.fromEpochMilliseconds(0),
          revokedAt: null,
        },
        null,
      ),
    ).toThrow(UnauthorizedException);
    expect(() =>
      assertSessionActive(
        {
          expiresAt: Temporal.Now.instant().add({ seconds: 60 }),
          revokedAt: null,
        },
        Temporal.Now.instant(),
      ),
    ).toThrow(UnauthorizedException);
    expect(hashToken(randomToken())).toHaveLength(64);
  });

  it('denies contributors review access and rejects cross-origin writes', async () => {
    const request = {
      method: 'GET',
      cookies: { '__Host-dawn-session': randomToken() },
      get: () => 'https://evil.example',
      is: () => 'application/json',
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
      getHandler: () => () => undefined,
      getClass: () => AuthService,
    } as unknown as ExecutionContext;
    const reflector = new Reflector();
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['ADMIN', 'EDITOR']);
    const guard = new AuthGuard(
      { actor: async () => actor } as unknown as AuthService,
      reflector,
    );
    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    request.method = 'POST';
    await expect(guard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
