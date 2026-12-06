import "server-only"
import { calculateConsolidationInstallment } from "@dawn/financial-domain"
import { withDatabase } from "@/prisma/db"
import type { Database } from "@/prisma/db"
import { AuthService } from "./auth-service"
import { ApiError, badRequest, forbidden, notFound } from "./api-error"
import { authSettings, type AuthActor, type AuthRole } from "./auth-policy"
import { EditorialService } from "./editorial-service"
import { InvitationsService } from "./invitations-service"
import { PaymentsService } from "./payments-service"
import { idempotencyKey } from "./paystack-policy"
import { enforceRateLimit } from "./rate-limit"
import {
	emailField,
	enumField,
	jsonBody,
	objectBody,
	positiveInteger,
	stringField,
} from "./validation"

const noStore = { "Cache-Control": "no-store" }

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
	const responseHeaders = new Headers(headers)
	responseHeaders.set("Content-Type", "application/json; charset=utf-8")
	responseHeaders.set("Cache-Control", "no-store")
	return new Response(JSON.stringify(data), { status, headers: responseHeaders })
}

function errorResponse(error: unknown) {
	if (error instanceof ApiError) {
		const names: Record<number, string> = {
			400: "Bad Request",
			401: "Unauthorized",
			403: "Forbidden",
			404: "Not Found",
			409: "Conflict",
			429: "Too Many Requests",
			502: "Bad Gateway",
		}
		return json(
			{
				statusCode: error.status,
				message: error.message,
				error: names[error.status] ?? "Request Error",
			},
			error.status,
		)
	}
	console.error("API request failed", error)
	return json(
		{
			statusCode: 500,
			message: "Internal server error",
			error: "Internal Server Error",
		},
		500,
	)
}

function readCookies(request: Request) {
	const cookies = new Map<string, string>()
	for (const part of (request.headers.get("cookie") ?? "").split(";")) {
		const separator = part.indexOf("=")
		if (separator > 0) {
			cookies.set(
				part.slice(0, separator).trim(),
				part.slice(separator + 1).trim(),
			)
		}
	}
	return cookies
}

function setCookie(
	headers: Headers,
	name: string,
	value: string,
	options: {
		secure: boolean
		maxAge?: number
		expires?: Date
		clear?: boolean
	},
) {
	const parts = [
		`${name}=${options.clear ? "" : value}`,
		"Path=/",
		"HttpOnly",
		"SameSite=Lax",
	]
	if (options.secure) parts.push("Secure")
	if (options.clear) {
		parts.push("Max-Age=0", "Expires=Thu, 01 Jan 1970 00:00:00 GMT")
	} else {
		if (options.maxAge !== undefined) parts.push(`Max-Age=${options.maxAge}`)
		if (options.expires) parts.push(`Expires=${options.expires.toUTCString()}`)
	}
	headers.append("Set-Cookie", parts.join("; "))
}

function requireJsonOrigin(request: Request, origin: string) {
	if (
		request.headers.get("origin") !== origin ||
		request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
			"application/json"
	) {
		throw forbidden("Invalid request origin or content type")
	}
}

async function actorFor(
	request: Request,
	auth: AuthService,
	env: Parameters<typeof authSettings>[0],
): Promise<AuthActor> {
	const settings = authSettings(env)
	return await auth.actor(readCookies(request).get(settings.sessionCookie))
}

function requireRole(actor: AuthActor, roles: readonly AuthRole[]) {
	if (!roles.includes(actor.role)) throw forbidden("Insufficient permissions")
}

function routeId(path: string, expression: RegExp) {
	const match = path.match(expression)
	if (!match) return undefined
	try {
		return decodeURIComponent(match[1])
	} catch {
		throw badRequest("Invalid route parameter")
	}
}

function articleDraft(body: Record<string, unknown>, updating = false) {
	const allowed = updating
		? [
				"type",
				"title",
				"slug",
				"summary",
				"category",
				"articleBody",
				"revision",
			]
		: ["type", "title", "slug", "summary", "category", "articleBody"]
	const input = objectBody(body, allowed)
	if (input.type !== "ARTICLE") throw badRequest("type must be ARTICLE")
	const title = stringField(input.title, "title", 8, 140)
	const slug = stringField(input.slug, "slug", 1, 160)
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
		throw badRequest("slug must contain lowercase letters, numbers, and hyphens")
	}
	const summary = stringField(input.summary, "summary", 20, 300)
	const category = stringField(input.category, "category", 1, 80)
	if (
		!Array.isArray(input.articleBody) ||
		input.articleBody.length < 1 ||
		input.articleBody.length > 500
	) {
		throw badRequest("articleBody must contain between 1 and 500 paragraphs")
	}
	const articleBody = input.articleBody.map((paragraph) =>
		stringField(paragraph, "articleBody item", 1, 20000),
	)
	return {
		type: "ARTICLE" as const,
		title,
		slug,
		summary,
		category,
		articleBody,
		...(updating
			? { revision: positiveInteger(input.revision, "revision") }
			: {}),
	}
}

function errorNameForStatus(status: number) {
	return (
		{
			400: "Bad Request",
			401: "Unauthorized",
			403: "Forbidden",
			404: "Not Found",
			409: "Conflict",
			429: "Too Many Requests",
			502: "Bad Gateway",
		}[status] ?? "Request Error"
	)
}

async function dispatch(
	request: Request,
	path: string,
	database: Database,
	env: Parameters<typeof authSettings>[0],
) {
	const auth = new AuthService(database, env)
	const invitations = new InvitationsService(database, env)
	const editorial = new EditorialService(database)
	const payments = new PaymentsService(database, env)
	const method = request.method.toUpperCase()

	if (path === "/auth/google/start" && method === "GET") {
		const settings = authSettings(env)
		enforceRateLimit(request)
		const login = await auth.start(new URL(request.url).searchParams.get("returnTo"))
		const headers = new Headers({ Location: login.url, ...noStore })
		setCookie(headers, settings.loginCookie, login.browser, {
			secure: settings.secure,
			maxAge: 600,
		})
		return new Response(null, { status: 302, headers })
	}

	if (path === "/auth/google/start-invited" && method === "POST") {
		const settings = authSettings(env)
		requireJsonOrigin(request, settings.origin)
		enforceRateLimit(request)
		const body = await jsonBody(request, ["token"])
		const token = stringField(body.token, "token", 43, 43)
		if (!/^[a-zA-Z0-9_-]{43}$/.test(token)) {
			throw badRequest("token must be a valid invitation token")
		}
		const login = await auth.start("/portal", token)
		const headers = new Headers(noStore)
		setCookie(headers, settings.loginCookie, login.browser, {
			secure: settings.secure,
			maxAge: 600,
		})
		return json({ url: login.url }, 201, headers)
	}

	if (path === "/auth/google/callback" && method === "GET") {
		const settings = authSettings(env)
		enforceRateLimit(request)
		const cookies = readCookies(request)
		const callbackUrl = new URL(settings.redirect)
		callbackUrl.search = new URL(request.url).search
		const headers = new Headers({ "Cache-Control": "no-store" })
		setCookie(headers, settings.loginCookie, "", {
			secure: settings.secure,
			clear: true,
		})
		try {
			const session = await auth.callback(
				callbackUrl,
				cookies.get(settings.loginCookie),
				cookies.get(settings.sessionCookie),
			)
			setCookie(headers, settings.sessionCookie, session.token, {
				secure: settings.secure,
				expires: session.expiresAt,
			})
			headers.set("Location", session.returnTo)
		} catch (error) {
			console.warn("Google sign-in callback failed")
			setCookie(headers, settings.sessionCookie, "", {
				secure: settings.secure,
				clear: true,
			})
			headers.set("Location", "/auth?error=signin_failed")
		}
		return new Response(null, { status: 302, headers })
	}

	if (path === "/auth/me" && method === "GET") {
		return json(await actorFor(request, auth, env))
	}

	if (path === "/auth/logout" && method === "POST") {
		await actorFor(request, auth, env)
		const settings = authSettings(env)
		requireJsonOrigin(request, settings.origin)
		const token = readCookies(request).get(settings.sessionCookie)
		if (!token) throw forbidden("Invalid session cookie")
		await auth.logout(token)
		const headers = new Headers(noStore)
		setCookie(headers, settings.sessionCookie, "", {
			secure: settings.secure,
			clear: true,
		})
		return json({ signedOut: true }, 201, headers)
	}

	if (path === "/auth/invitations" && ["GET", "POST"].includes(method)) {
		const actor = await actorFor(request, auth, env)
		if (method === "POST") requireJsonOrigin(request, authSettings(env).origin)
		requireRole(actor, ["ADMIN"])
		enforceRateLimit(request, actor.id)
		if (method === "GET") return json(await invitations.list())
		const body = await jsonBody(request, ["email"])
		return json(await invitations.create(actor.id, emailField(body.email)), 201)
	}

	const revokeId = routeId(
		path,
		/^\/auth\/invitations\/([^/]+)\/revoke$/,
	)
	if (revokeId && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		requireRole(actor, ["ADMIN"])
		enforceRateLimit(request, actor.id)
		return json(await invitations.revoke(actor.id, revokeId), 201)
	}

	if (path === "/editorial/articles" && method === "GET") {
		const url = new URL(request.url)
		return json(
			await editorial.listPublished(
				url.searchParams.get("q") ?? undefined,
				url.searchParams.get("category") ?? undefined,
			),
		)
	}

	if (path === "/editorial/articles" && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		const input = articleDraft(await jsonBody(request, [
			"type",
			"title",
			"slug",
			"summary",
			"category",
			"articleBody",
		]))
		return json(await editorial.createDraft(actor, input), 201)
	}

	if (path === "/editorial/workspace" && method === "GET") {
		return json(await editorial.getWorkspace(await actorFor(request, auth, env)))
	}

	if (path === "/editorial/submissions" && method === "GET") {
		return json(await editorial.listOwn(await actorFor(request, auth, env)))
	}

	if (
		(path === "/editorial/review-queue" || path === "/editorial/review") &&
		method === "GET"
	) {
		const actor = await actorFor(request, auth, env)
		requireRole(actor, ["ADMIN", "EDITOR"])
		return json(await editorial.reviewQueue())
	}

	const submitId = routeId(
		path,
		/^\/editorial\/submissions\/([^/]+)\/submit$/,
	)
	if (submitId && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		const body = await jsonBody(request, ["revision"])
		const revision =
			body.revision === undefined
				? undefined
				: positiveInteger(body.revision, "revision")
		return json(await editorial.submitForReview(actor, submitId, revision), 201)
	}

	const reviewId = routeId(
		path,
		/^\/editorial\/submissions\/([^/]+)\/review$/,
	)
	if (reviewId && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		requireRole(actor, ["ADMIN", "EDITOR"])
		const body = await jsonBody(request, ["decision", "notes"])
		const decision = enumField(
			body.decision,
			["APPROVED", "CHANGES_REQUESTED", "REJECTED"] as const,
			"decision",
		)
		const notes =
			body.notes === undefined
				? undefined
				: stringField(body.notes, "notes", 0, 4000)
		return json(
			await editorial.review(actor, reviewId, decision, notes),
			201,
		)
	}

	const publishId = routeId(
		path,
		/^\/editorial\/submissions\/([^/]+)\/publish$/,
	)
	if (publishId && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		requireRole(actor, ["ADMIN", "EDITOR"])
		await jsonBody(request, [])
		return json(await editorial.publish(actor, publishId), 201)
	}

	const submissionId = routeId(
		path,
		/^\/editorial\/submissions\/([^/]+)$/,
	)
	if (submissionId && method === "GET") {
		return json(
			await editorial.read(
				await actorFor(request, auth, env),
				submissionId,
			),
		)
	}
	if (submissionId && method === "PATCH") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		const input = articleDraft(
			await jsonBody(request, [
				"type",
				"title",
				"slug",
				"summary",
				"category",
				"articleBody",
				"revision",
			]),
			true,
		)
		if (input.revision === undefined) {
			throw badRequest("revision is required")
		}
		return json(
			await editorial.updateDraft(actor, submissionId, {
				...input,
				revision: input.revision,
			}),
		)
	}

	if (path === "/payments/paystack/checkout" && method === "POST") {
		const actor = await actorFor(request, auth, env)
		requireJsonOrigin(request, authSettings(env).origin)
		const body = await jsonBody(request, ["amount", "itemName"])
		const amount = stringField(body.amount, "amount", 1, 11)
		if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(amount)) {
			throw badRequest("amount must be a valid ZAR amount")
		}
		const itemName = stringField(body.itemName, "itemName", 1, 120)
		const key = request.headers.get("x-idempotency-key")
		return json(
			await payments.createCheckout(
				actor,
				{ amount, itemName },
				idempotencyKey(key),
			),
			201,
		)
	}

	if (path === "/payments/paystack/webhook" && method === "POST") {
		const rawBody = new Uint8Array(await request.arrayBuffer())
		return json(
			await payments.webhook(
				rawBody,
				request.headers.get("x-paystack-signature"),
			),
		)
	}

	const transactionReference = routeId(
		path,
		/^\/payments\/paystack\/transactions\/([^/]+)$/,
	)
	if (transactionReference && method === "GET") {
		if (
			!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
				transactionReference,
			)
		) {
			throw badRequest("Validation failed (uuid is expected)")
		}
		return json(
			await payments.verify(
				await actorFor(request, auth, env),
				transactionReference,
			),
		)
	}

	throw notFound("Endpoint not found")
}

function isKnownApiPath(path: string) {
	return [
		"/auth/google/start",
		"/auth/google/start-invited",
		"/auth/google/callback",
		"/auth/me",
		"/auth/logout",
		"/auth/invitations",
		"/editorial/articles",
		"/editorial/workspace",
		"/editorial/submissions",
		"/editorial/review",
		"/editorial/review-queue",
		"/payments/paystack/checkout",
		"/payments/paystack/webhook",
		"/calculators/consolidation",
	].includes(path) ||
		/^\/auth\/invitations\/[^/]+\/revoke$/.test(path) ||
		/^\/editorial\/submissions\/[^/]+(?:\/(?:submit|review|publish))?$/.test(
			path,
		) ||
		/^\/payments\/paystack\/transactions\/[^/]+$/.test(path)
}

export async function handleApiRequest(request: Request): Promise<Response> {
	const url = new URL(request.url)
	if (url.pathname === "/api/health") {
		return json({ status: "ok" })
	}
	if (!url.pathname.startsWith("/api/")) {
		return json(
			{
				statusCode: 404,
				message: "Endpoint not found",
				error: errorNameForStatus(404),
			},
			404,
		)
	}
	const path = url.pathname.slice("/api".length)
	if (!isKnownApiPath(path)) {
		return errorResponse(notFound("Endpoint not found"))
	}
	if (path === "/calculators/consolidation") {
		if (request.method.toUpperCase() !== "POST") {
			return errorResponse(notFound("Endpoint not found"))
		}
		try {
			const body = await jsonBody(request, [
				"principal",
				"annualRate",
				"termMonths",
			])
			return json(
				calculateConsolidationInstallment({
					principal: stringField(body.principal, "principal", 1, 64),
					annualRate: stringField(body.annualRate, "annualRate", 1, 64),
					termMonths: positiveInteger(body.termMonths, "termMonths"),
				}),
				201,
			)
		} catch (error) {
			return errorResponse(error)
		}
	}

	try {
		return await withDatabase((database, env) =>
			dispatch(request, path, database, env),
		)
	} catch (error) {
		return errorResponse(error)
	}
}
