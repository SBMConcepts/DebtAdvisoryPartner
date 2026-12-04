import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Temporal } from 'temporal-polyfill';
import { db } from '../../../prisma/db';
import {
  assertSessionActive,
  assertPendingInvitation,
  authSettings,
  hashToken,
  googleIdentity,
  normalizedEmail,
  portalReturnPath,
  randomToken,
} from './auth-policy';

type InvitationAccess = {
  id: string;
  email: string;
  acceptedAt: unknown;
  revokedAt: unknown;
};

function isInvitationAccess(value: unknown): value is InvitationAccess {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'email' in value &&
    typeof value.email === 'string' &&
    'acceptedAt' in value &&
    'revokedAt' in value
  );
}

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

  async start(returnTo: unknown, invitationToken?: string) {
    const invitation = invitationToken
      ? await db.orm.public.ContributorInvitation.where({
          tokenHash: hashToken(invitationToken),
        }).first()
      : null;
    if (invitationToken) assertPendingInvitation(invitation);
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
      invitationId: invitation?.id,
      invitationTokenHash: invitation?.tokenHash,
    });
    const url = client.buildAuthorizationUrl(configuration, {
      redirect_uri: settings.redirect,
      scope: 'openid email profile',
      response_type: 'code',
      state,
      nonce,
      code_challenge: await client.calculatePKCECodeChallenge(verifier),
      code_challenge_method: 'S256',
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
    const identity = googleIdentity(claims);
    const workspaceClaimVerified = claims.hd === authSettings().domain;
    const token = randomToken();
    const expiresAt = Temporal.Now.instant().add({ hours: 8 });

    await db.transaction(async (transaction) => {
      let user = await transaction.orm.public.User.where({
        authUserId: identity.authUserId,
      }).first();
      const workspaceVerified =
        workspaceClaimVerified &&
        (!login.invitationId || Boolean(user?.workspaceVerified));
      let invitationId: string | undefined;
      let acceptedInvitation: InvitationAccess | null = null;

      if (login.invitationId) {
        const invitation =
          await transaction.orm.public.ContributorInvitation.where({
            id: login.invitationId,
          })
            .forNoKeyUpdate()
            .first();
        assertPendingInvitation(invitation);
        if (
          !invitation ||
          invitation.tokenHash !== login.invitationTokenHash ||
          invitation.email !== identity.email
        ) {
          throw new ForbiddenException('Invitation is unavailable');
        }
        invitationId = invitation.id;
      } else if (user?.workspaceVerified && !workspaceVerified) {
        throw new ForbiddenException('A managed Workspace account is required');
      } else if (user && !user.workspaceVerified) {
        const invitationResult: unknown =
          await transaction.orm.public.ContributorInvitation.where({
            acceptedUserId: user.id,
          })
            .forNoKeyUpdate()
            .first();
        if (
          invitationResult !== null &&
          !isInvitationAccess(invitationResult)
        ) {
          throw new ForbiddenException('Contributor access is unavailable');
        }
        acceptedInvitation = invitationResult;
        if (
          acceptedInvitation &&
          (!acceptedInvitation.acceptedAt ||
            acceptedInvitation.revokedAt ||
            acceptedInvitation.email !== identity.email)
        ) {
          throw new ForbiddenException('Contributor access has been revoked');
        }
        if (acceptedInvitation) invitationId = acceptedInvitation.id;
        else if (!workspaceVerified)
          throw new ForbiddenException('An invitation is required');
      } else if (!user && !workspaceVerified) {
        throw new ForbiddenException('An invitation is required');
      }

      if (
        acceptedInvitation &&
        (!acceptedInvitation.acceptedAt ||
          acceptedInvitation.revokedAt ||
          acceptedInvitation.email !== identity.email)
      ) {
        throw new ForbiddenException('An invitation is required');
      }
      if (acceptedInvitation) invitationId = acceptedInvitation.id;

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
          workspaceVerified: workspaceVerified && !login.invitationId,
        });
      }

      if (user.disabledAt)
        throw new UnauthorizedException('Account is disabled');

      if (workspaceVerified && !user.workspaceVerified && !acceptedInvitation) {
        await transaction.orm.public.User.where({ id: user.id }).update({
          workspaceVerified: true,
        });
      }

      if (login.invitationId) {
        await transaction.orm.public.ContributorInvitation.where({
          id: login.invitationId,
        }).update({
          acceptedAt: Temporal.Now.instant(),
          acceptedUserId: user.id,
        });
        await transaction.orm.public.AuditLog.create({
          actorId: user.id,
          action: 'INVITATION_ACCEPTED',
          entity: 'ContributorInvitation',
          entityId: login.invitationId,
        });
      }

      if (previousSession) {
        await transaction.orm.public.AuthSession.where({
          tokenHash: hashToken(previousSession),
        }).update({ revokedAt: Temporal.Now.instant() });
      }

      await transaction.orm.public.AuthSession.create({
        tokenHash: hashToken(token),
        userId: user.id,
        expiresAt,
        workspaceVerified,
        invitationId: workspaceVerified ? null : invitationId,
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

    if (!session.workspaceVerified) {
      const invitation = session.invitationId
        ? await db.orm.public.ContributorInvitation.where({
            id: session.invitationId,
          }).first()
        : null;
      if (
        !invitation?.acceptedAt ||
        invitation.revokedAt ||
        invitation.acceptedUserId !== user.id ||
        invitation.email !== normalizedEmail(user.email)
      ) {
        throw new UnauthorizedException('Contributor access has been revoked');
      }
    }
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
