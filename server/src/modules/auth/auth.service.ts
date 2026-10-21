import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../prisma/db';
import {
  assertSessionActive,
  authSettings,
  hashToken,
  portalReturnPath,
  randomToken,
  workspaceIdentity,
} from './auth-policy';

@Injectable()
export class AuthService {
  private configuration?: Promise<import('openid-client').Configuration>;

  private async oidc() {
    const client = await import('openid-client');
    const settings = authSettings();
    if (!this.configuration) {
      this.configuration = client
        .discovery(
          new URL('https://accounts.google.com'),
          settings.clientId,
          settings.clientSecret,
        )
        .then((configuration) => {
          client.enableNonRepudiationChecks(configuration);
          return configuration;
        })
        .catch((error: unknown) => {
          this.configuration = undefined;
          throw error;
        });
    }
    return { client, configuration: await this.configuration };
  }

  async start(returnTo: unknown) {
    const { client, configuration } = await this.oidc();
    const settings = authSettings();
    const state = randomToken();
    const browser = randomToken();
    const nonce = randomToken();
    const verifier = client.randomPKCECodeVerifier();
    await db.orm.public.OAuthLogin.create({
      state,
      browserHash: hashToken(browser),
      nonce,
      verifier,
      returnTo: portalReturnPath(returnTo),
      expiresAt: Temporal.Now.instant().add({ minutes: 10 }),
    });
    const url = client.buildAuthorizationUrl(configuration, {
      redirect_uri: settings.redirect,
      scope: 'openid email profile',
      response_type: 'code',
      state,
      nonce,
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
      hd: settings.domain,
      prompt: 'select_account',
    });
    return { browser, url: url.href };
  }

  async callback(url: URL, browser: unknown, previousSession?: string) {
    const state = url.searchParams.get('state');
    if (!state || typeof browser !== 'string' || !browser)
      throw new UnauthorizedException('Invalid login transaction');
    const login = await db.transaction(async (transaction) => {
      const record = await transaction.orm.public.OAuthLogin.where({ state })
        .forNoKeyUpdate()
        .first();
      if (
        !record ||
        record.consumedAt ||
        record.expiresAt.epochMilliseconds <= Date.now() ||
        record.browserHash !== hashToken(browser)
      ) {
        throw new UnauthorizedException('Invalid login transaction');
      }
      await transaction.orm.public.OAuthLogin.where({ id: record.id }).update({
        consumedAt: Temporal.Now.instant(),
      });
      return record;
    });
    const { client, configuration } = await this.oidc();
    const tokens = await client.authorizationCodeGrant(configuration, url, {
      pkceCodeVerifier: login.verifier,
      expectedState: login.state,
      expectedNonce: login.nonce,
      idTokenExpected: true,
    });
    const claims = tokens.claims();
    if (!claims) throw new UnauthorizedException('Missing identity token');
    const identity = workspaceIdentity(claims, authSettings().domain);
    const token = randomToken();
    const expiresAt = Temporal.Now.instant().add({ hours: 8 });
    await db.transaction(async (transaction) => {
      let user = await transaction.orm.public.User.where({
        authUserId: identity.authUserId,
      }).first();
      if (!user) {
        if (
          await transaction.orm.public.User.where({
            email: identity.email,
          }).first()
        ) {
          throw new ConflictException(
            'Account linking requires administrator approval',
          );
        }
        user = await transaction.orm.public.User.create({
          ...identity,
          role: 'CONTRIBUTOR',
        });
      }
      if (user.disabledAt)
        throw new UnauthorizedException('Account is disabled');
      if (previousSession) {
        await transaction.orm.public.AuthSession.where({
          tokenHash: hashToken(previousSession),
        }).update({ revokedAt: Temporal.Now.instant() });
      }
      await transaction.orm.public.AuthSession.create({
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt,
      });
      await transaction.orm.public.AuditLog.create({
        actorId: user.id,
        action: 'SIGNED_IN',
        entity: 'User',
        entityId: user.id,
      });
    });
    return {
      token,
      expiresAt: new Date(expiresAt.epochMilliseconds),
      returnTo: login.returnTo,
    };
  }

  async actor(token: unknown) {
    if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{43}$/.test(token))
      throw new UnauthorizedException('Sign in required');
    const session = await db.orm.public.AuthSession.where({
      tokenHash: hashToken(token),
    }).first();
    if (!session) throw new UnauthorizedException('Sign in required');
    const user = await db.orm.public.User.where({ id: session.userId }).first();
    if (!user) throw new UnauthorizedException('Sign in required');
    assertSessionActive(session, user.disabledAt);
    return { id: user.id, email: user.email, role: user.role };
  }

  async logout(token: string) {
    await db.transaction(async (transaction) => {
      const session = await transaction.orm.public.AuthSession.where({
        tokenHash: hashToken(token),
      })
        .forNoKeyUpdate()
        .first();
      if (!session || session.revokedAt) return;
      await transaction.orm.public.AuthSession.where({ id: session.id }).update(
        { revokedAt: Temporal.Now.instant() },
      );
      await transaction.orm.public.AuditLog.create({
        actorId: session.userId,
        action: 'SIGNED_OUT',
        entity: 'User',
        entityId: session.userId,
      });
    });
  }
}
