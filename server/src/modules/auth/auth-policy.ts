import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import type { Temporal } from 'temporal-polyfill';

export type AuthRole = 'ADMIN' | 'EDITOR' | 'CONTRIBUTOR';
export interface AuthActor {
  id: string;
  email: string;
  role: AuthRole;
}

export function randomToken() {
  return randomBytes(32).toString('base64url');
}

export function hashToken(value: string) {
  return createHash('sha256').update(value).digest('hex');
}

export function portalReturnPath(value: unknown) {
  if (typeof value !== 'string') return '/portal';
  if (!/^\/portal(?:\/[a-zA-Z0-9_-]+)*$/.test(value)) return '/portal';
  return value;
}

export function workspaceIdentity(
  claims: Record<string, unknown>,
  domain: string,
) {
  if (
    claims.hd !== domain ||
    claims.email_verified !== true ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    typeof claims.email !== 'string' ||
    !claims.email
  ) {
    throw new ForbiddenException('A managed Workspace account is required');
  }
  return {
    authUserId: claims.sub,
    email: claims.email,
    firstName: typeof claims.given_name === 'string' ? claims.given_name : '',
    lastName: typeof claims.family_name === 'string' ? claims.family_name : '',
  };
}

export function normalizedEmail(email: string) {
  return email.trim().toLowerCase();
}

export function googleIdentity(claims: Record<string, unknown>) {
  if (
    claims.email_verified !== true ||
    typeof claims.sub !== 'string' ||
    !claims.sub ||
    typeof claims.email !== 'string' ||
    !claims.email.trim()
  ) {
    throw new ForbiddenException('A verified Google account is required');
  }
  return {
    authUserId: claims.sub,
    email: normalizedEmail(claims.email),
    firstName: typeof claims.given_name === 'string' ? claims.given_name : '',
    lastName: typeof claims.family_name === 'string' ? claims.family_name : '',
  };
}

export function assertPendingInvitation(
  invitation:
    | {
        expiresAt: Temporal.Instant;
        acceptedAt: Temporal.Instant | null;
        revokedAt: Temporal.Instant | null;
      }
    | null
    | undefined,
) {
  if (
    !invitation ||
    invitation.revokedAt ||
    invitation.acceptedAt ||
    invitation.expiresAt.epochMilliseconds <= Date.now()
  ) {
    throw new ForbiddenException('Invitation is unavailable');
  }
}

export function assertSessionActive(
  session: {
    expiresAt: Temporal.Instant;
    revokedAt: Temporal.Instant | null;
  },
  disabledAt: Temporal.Instant | null,
) {
  if (
    session.revokedAt ||
    disabledAt ||
    session.expiresAt.epochMilliseconds <= Date.now()
  ) {
    throw new UnauthorizedException('Session has expired or been revoked');
  }
}

export function authSettings() {
  const required = (name: string) => {
    const value = process.env[name];
    if (!value) throw new Error(`Missing authentication setting: ${name}`);
    return value;
  };
  const origin = new URL(required('PUBLIC_ORIGIN'));
  const redirect = new URL(required('GOOGLE_REDIRECT_URI'));
  const secure = origin.protocol === 'https:';
  if (
    (!secure &&
      !(
        process.env.NODE_ENV !== 'production' && origin.hostname === 'localhost'
      )) ||
    origin.origin !== origin.href.replace(/\/$/, '') ||
    redirect.origin !== origin.origin ||
    redirect.pathname !== '/api/auth/google/callback' ||
    redirect.search ||
    redirect.hash
  ) {
    throw new Error('Invalid authentication origin or redirect URI');
  }
  return {
    origin: origin.origin,
    redirect: redirect.href,
    domain: required('GOOGLE_WORKSPACE_DOMAIN'),
    clientId: required('GOOGLE_CLIENT_ID'),
    clientSecret: required('GOOGLE_CLIENT_SECRET'),
    secure,
    sessionCookie: secure ? '__Host-dawn-session' : 'dawn-dev-session',
    loginCookie: secure ? '__Host-dawn-login' : 'dawn-dev-login',
  };
}
