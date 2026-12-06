import { createHash, randomBytes } from "node:crypto"
import type { Temporal } from "temporal-polyfill"
import { forbidden, unauthorized } from "./api-error"
import type { RuntimeEnv } from "@/prisma/db"

export type AuthRole = "ADMIN" | "EDITOR" | "CONTRIBUTOR"
export interface AuthActor {
	id: string
	email: string
	role: AuthRole
}

export function randomToken() {
	return randomBytes(32).toString("base64url")
}

export function hashToken(value: string) {
	return createHash("sha256").update(value).digest("hex")
}

export function portalReturnPath(value: unknown) {
	if (typeof value !== "string") return "/portal"
	if (!/^\/portal(?:\/[a-zA-Z0-9_-]+)*$/.test(value)) return "/portal"
	return value
}

export function normalizedEmail(email: string) {
	return email.trim().toLowerCase()
}

export function googleIdentity(claims: Record<string, unknown>) {
	if (
		claims.email_verified !== true ||
		typeof claims.sub !== "string" ||
		!claims.sub ||
		typeof claims.email !== "string" ||
		!claims.email.trim()
	) {
		throw forbidden("A verified Google account is required")
	}
	return {
		authUserId: claims.sub,
		email: normalizedEmail(claims.email),
		firstName: typeof claims.given_name === "string" ? claims.given_name : "",
		lastName: typeof claims.family_name === "string" ? claims.family_name : "",
	}
}

export function assertPendingInvitation(
	invitation:
		| {
				expiresAt: Temporal.Instant
				acceptedAt: Temporal.Instant | null
				revokedAt: Temporal.Instant | null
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
		throw forbidden("Invitation is unavailable")
	}
}

export function assertSessionActive(
	session: {
		expiresAt: Temporal.Instant
		revokedAt: Temporal.Instant | null
	},
	disabledAt: Temporal.Instant | null,
) {
	if (
		session.revokedAt ||
		disabledAt ||
		session.expiresAt.epochMilliseconds <= Date.now()
	) {
		throw unauthorized("Session has expired or been revoked")
	}
}

function required(env: RuntimeEnv, name: keyof RuntimeEnv): string {
	const value = env[name]
	if (typeof value !== "string" || !value) {
		throw new Error(`Missing authentication setting: ${name}`)
	}
	return value
}

export function authSettings(env: RuntimeEnv) {
	const origin = new URL(required(env, "PUBLIC_ORIGIN"))
	const redirect = new URL(required(env, "GOOGLE_REDIRECT_URI"))
	const secure = origin.protocol === "https:"
	if (
		(!secure &&
			!(env.NODE_ENV !== "production" && origin.hostname === "localhost")) ||
		origin.origin !== origin.href.replace(/\/$/, "") ||
		origin.search ||
		origin.hash ||
		redirect.origin !== origin.origin ||
		redirect.pathname !== "/api/auth/google/callback" ||
		redirect.search ||
		redirect.hash
	) {
		throw new Error("Invalid authentication origin or redirect URI")
	}
	return {
		origin: origin.origin,
		redirect: redirect.href,
		domain: required(env, "GOOGLE_WORKSPACE_DOMAIN"),
		clientId: required(env, "GOOGLE_CLIENT_ID"),
		clientSecret: required(env, "GOOGLE_CLIENT_SECRET"),
		secure,
		sessionCookie: secure ? "__Host-dawn-session" : "dawn-dev-session",
		loginCookie: secure ? "__Host-dawn-login" : "dawn-dev-login",
	}
}
