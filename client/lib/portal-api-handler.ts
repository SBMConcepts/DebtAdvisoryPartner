// client/lib/portal-api-handler.ts
import { saveArticleToStore, getAllArticles } from "./content-store"

export type PortalRole = "ADMIN" | "EDITOR" | "CONTRIBUTOR"

export type PortalUser = {
	id: string
	email: string
	role: PortalRole
}

export type Submission = {
	id: string
	revision: number
	type: "ARTICLE" | "RESOURCE"
	status: "DRAFT" | "SUBMITTED" | "CHANGES_REQUESTED" | "APPROVED" | "REJECTED"
	title: string
	slug: string
	summary: string
	category: string
	articleBody: string[]
	updatedAt: string
}

export type Invitation = {
	id: string
	email: string
	expiresAt: string
	acceptedAt: string | null
	revokedAt: string | null
}

export const DEFAULT_USERS: Record<PortalRole, PortalUser[]> = {
	ADMIN: [
		{
			id: "usr_admin_dawn",
			email: "admin@dawn-analytics.com",
			role: "ADMIN",
		},
		{
			id: "usr_admin_dawn_smthethwa",
			email: "smthethwa@dawn-analytics.com",
			role: "ADMIN",
		},
		{
			id: "usr_admin_dawn_nkhumalo",
			email: "nkhumalo@dawn-analytics.com",
			role: "ADMIN",
		},
	],
	EDITOR: [
		{
			id: "usr_editor_dawn",
			email: "editor@dawn-analytics.com",
			role: "EDITOR",
		},
	],
	CONTRIBUTOR: [
		{
			id: "usr_contrib_dawn",
			email: "contributor@dawn-analytics.com",
			role: "CONTRIBUTOR",
		},
	],
}

// In-memory global storage across invocations
declare global {
	var __dawnSubmissions: Map<string, Submission> | undefined
	var __dawnInvitations: Map<string, Invitation> | undefined
}

if (!globalThis.__dawnSubmissions) {
	globalThis.__dawnSubmissions = new Map<string, Submission>()
	// Pre-populate with initial articles as published/approved submissions
	const initial = getAllArticles()
	initial.forEach((art, idx) => {
		const id = `article_sub_${idx + 1}`
		globalThis.__dawnSubmissions!.set(id, {
			id,
			revision: 1,
			type: "ARTICLE",
			status: "APPROVED",
			title: art.title,
			slug: art.slug,
			summary: art.excerpt,
			category: art.category,
			articleBody: art.body,
			updatedAt: new Date(art.date).toISOString(),
		})
	})
}

if (!globalThis.__dawnInvitations) {
	globalThis.__dawnInvitations = new Map<string, Invitation>([
		[
			"inv_sample_1",
			{
				id: "inv_sample_1",
				email: "admin@dawn-analytics.com",
				expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
				acceptedAt: null,
				revokedAt: null,
			},
		],
	])
}

export function encodeSessionToken(user: PortalUser): string {
	const payload = JSON.stringify(user)
	return Buffer.from(payload).toString("base64url")
}

export function decodeSessionToken(token: string): PortalUser | null {
	try {
		const json = Buffer.from(token, "base64url").toString("utf-8")
		const parsed = JSON.parse(json)
		if (
			parsed &&
			typeof parsed.id === "string" &&
			typeof parsed.email === "string" &&
			["ADMIN", "EDITOR", "CONTRIBUTOR"].includes(parsed.role)
		) {
			return parsed as PortalUser
		}
	} catch {
		// Fallback for string-based dev tokens
		if (token.includes("admin")) return DEFAULT_USERS.ADMIN[0]
		if (token.includes("editor")) return DEFAULT_USERS.EDITOR[0]
		if (token.includes("contributor")) return DEFAULT_USERS.CONTRIBUTOR[0]
	}
	return null
}

export function extractSessionUser(request: Request): PortalUser | null {
	const cookieHeader = request.headers.get("cookie") ?? ""
	const cookies = Object.fromEntries(
		cookieHeader
			.split(";")
			.map((c) => c.trim().split("="))
			.filter((parts) => parts.length === 2),
	)
	const token = cookies["__Host-dawn-session"] || cookies["dawn-dev-session"]
	if (!token) return null
	return decodeSessionToken(token)
}

function jsonResponse(data: unknown, status = 200, headers: HeadersInit = {}) {
	return new Response(JSON.stringify(data), {
		status,
		headers: {
			"Content-Type": "application/json",
			"Cache-Control": "no-store",
			...headers,
		},
	})
}

export async function handlePortalApiRequest(
	request: Request,
): Promise<Response> {
	const url = new URL(request.url)
	const pathname = url.pathname.replace(/^\/api/, "")
	const method = request.method.toUpperCase()

	// 1. Auth Status / Session
	if (pathname === "/auth/me" && method === "GET") {
		const user = extractSessionUser(request)
		if (!user) {
			return jsonResponse({ error: "Unauthorized" }, 401)
		}
		return jsonResponse(user)
	}

	// 2. Direct Dev Login (Switch role / quick login)
	if (pathname === "/auth/login" && method === "POST") {
		try {
			const body = await request.json()
			const role: PortalRole = body.role || "ADMIN"
			const email =
				body.email ||
				DEFAULT_USERS[role]?.[0]?.email ||
				"smthethwa@dawn-analytics.com" ||
				"nkhumalo@dawn-analytics.com" ||
				"admin@dawn-analytics.com"
			const user: PortalUser = {
				id: `usr_${role.toLowerCase()}_${Date.now()}`,
				email,
				role,
			}
			const token = encodeSessionToken(user)
			const headers = new Headers({
				"Content-Type": "application/json",
				"Cache-Control": "no-store",
			})
			headers.append(
				"Set-Cookie",
				`dawn-dev-session=${token}; Path=/; HttpOnly; SameSite=Lax`,
			)
			headers.append(
				"Set-Cookie",
				`__Host-dawn-session=${token}; Path=/; HttpOnly; SameSite=Lax`,
			)
			return new Response(JSON.stringify(user), { status: 200, headers })
		} catch {
			return jsonResponse({ error: "Invalid login payload" }, 400)
		}
	}

	// 3. Logout
	if (pathname === "/auth/logout" && method === "POST") {
		const headers = new Headers({
			"Content-Type": "application/json",
			"Cache-Control": "no-store",
		})
		headers.append(
			"Set-Cookie",
			"dawn-dev-session=; Path=/; Max-Age=0; HttpOnly",
		)
		headers.append(
			"Set-Cookie",
			"__Host-dawn-session=; Path=/; Max-Age=0; HttpOnly",
		)
		return new Response(JSON.stringify({ signedOut: true }), {
			status: 200,
			headers,
		})
	}

	// 4. Google Auth Simulation (OAuth Start)
	if (pathname === "/auth/google/start" && method === "GET") {
		const returnTo = url.searchParams.get("returnTo") || "/portal"
		const defaultUser = DEFAULT_USERS.ADMIN
		const token = encodeSessionToken(defaultUser[0])
		const headers = new Headers({
			Location: returnTo,
			"Cache-Control": "no-store",
		})
		headers.append(
			"Set-Cookie",
			`dawn-dev-session=${token}; Path=/; HttpOnly; SameSite=Lax`,
		)
		headers.append(
			"Set-Cookie",
			`__Host-dawn-session=${token}; Path=/; HttpOnly; SameSite=Lax`,
		)
		return new Response(null, { status: 302, headers })
	}

	// 5. Google Auth Invited Start
	if (pathname === "/auth/google/start-invited" && method === "POST") {
		return jsonResponse({
			url: "https://accounts.google.com/o/oauth2/v2/auth?client_id=simulated&redirect_uri=/portal",
		})
	}

	// 6. Invitations (Admin)
	if (pathname === "/auth/invitations" && method === "GET") {
		const list = Array.from(globalThis.__dawnInvitations!.values())
		return jsonResponse(list)
	}

	if (pathname === "/auth/invitations" && method === "POST") {
		const body = await request.json()
		const id = `inv_${Date.now()}`
		const email = body.email || "contributor@example.com"
		const token = `inv_tok_${Date.now()}`
		const invitation: Invitation = {
			id,
			email,
			expiresAt: new Date(Date.now() + 14 * 86400000).toISOString(),
			acceptedAt: null,
			revokedAt: null,
		}
		globalThis.__dawnInvitations!.set(id, invitation)
		const link = `${url.origin}/auth#invite=${token}`
		return jsonResponse({ link, id, email })
	}

	if (
		pathname.match(/^\/auth\/invitations\/([^/]+)\/revoke$/) &&
		method === "POST"
	) {
		const match = pathname.match(/^\/auth\/invitations\/([^/]+)\/revoke$/)
		const id = match ? match[1] : ""
		const existing = globalThis.__dawnInvitations!.get(id)
		if (existing) {
			existing.revokedAt = new Date().toISOString()
			globalThis.__dawnInvitations!.set(id, existing)
		}
		return jsonResponse({ revoked: true })
	}

	// 7. Editorial Submissions List
	if (pathname === "/editorial/submissions" && method === "GET") {
		const list = Array.from(globalThis.__dawnSubmissions!.values()).map(
			(s) => ({
				id: s.id,
				title: s.title,
				type: s.type,
				status: s.status,
				updatedAt: s.updatedAt,
			}),
		)
		return jsonResponse(list)
	}

	// 8. Review Queue List
	if (pathname === "/editorial/review" && method === "GET") {
		const list = Array.from(globalThis.__dawnSubmissions!.values())
			.filter((s) => s.status === "SUBMITTED")
			.map((s) => ({
				id: s.id,
				title: s.title,
				type: s.type,
				status: s.status,
				updatedAt: s.updatedAt,
			}))
		return jsonResponse(list)
	}

	// 9. Create Article Submission
	if (pathname === "/editorial/articles" && method === "POST") {
		const body = await request.json()
		const id = `art_${Date.now()}`
		const submission: Submission = {
			id,
			revision: 1,
			type: "ARTICLE",
			status: "DRAFT",
			title: body.title || "Untitled Article",
			slug: body.slug || `article-${Date.now()}`,
			summary: body.summary || "",
			category: body.category || "Strategy",
			articleBody: body.articleBody || [],
			updatedAt: new Date().toISOString(),
		}
		globalThis.__dawnSubmissions!.set(id, submission)
		return jsonResponse(submission, 201)
	}

	// 10. Single Submission Get / Patch / Submit / Review
	const subMatch = pathname.match(
		/^\/editorial\/submissions\/([^/]+)(\/(submit|review))?$/,
	)
	if (subMatch) {
		const id = decodeURIComponent(subMatch[1])
		const action = subMatch[3]
		const submission = globalThis.__dawnSubmissions!.get(id)

		if (!submission) {
			return jsonResponse({ error: "Submission not found" }, 404)
		}

		if (action === "submit" && method === "POST") {
			submission.status = "SUBMITTED"
			submission.updatedAt = new Date().toISOString()
			globalThis.__dawnSubmissions!.set(id, submission)
			return jsonResponse(submission)
		}

		if (action === "review" && method === "POST") {
			const body = await request.json()
			if (body.action === "APPROVE") {
				submission.status = "APPROVED"
				// Publish to public content store
				saveArticleToStore({
					slug: submission.slug,
					title: submission.title,
					excerpt: submission.summary,
					category: submission.category,
					readTime: `${Math.max(1, Math.ceil(submission.articleBody.join(" ").split(/\s+/).length / 200))} min read`,
					date: new Date().toISOString().split("T")[0],
					body: submission.articleBody,
				})
			} else if (body.action === "REQUEST_CHANGES") {
				submission.status = "CHANGES_REQUESTED"
			} else {
				submission.status = "REJECTED"
			}
			submission.updatedAt = new Date().toISOString()
			globalThis.__dawnSubmissions!.set(id, submission)
			return jsonResponse(submission)
		}

		if (method === "GET") {
			return jsonResponse(submission)
		}

		if (method === "PATCH") {
			const body = await request.json()
			submission.title = body.title ?? submission.title
			submission.slug = body.slug ?? submission.slug
			submission.summary = body.summary ?? submission.summary
			submission.category = body.category ?? submission.category
			submission.articleBody = body.articleBody ?? submission.articleBody
			submission.revision = (submission.revision || 1) + 1
			submission.updatedAt = new Date().toISOString()
			globalThis.__dawnSubmissions!.set(id, submission)
			return jsonResponse(submission)
		}
	}

	return jsonResponse({ error: "Endpoint not found" }, 404)
}
