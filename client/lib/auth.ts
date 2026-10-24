import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { decodeSessionToken } from "./portal-api-handler"

export type PortalRole = "ADMIN" | "EDITOR" | "CONTRIBUTOR"
export type PortalUser = { id: string; email: string; role: PortalRole }

export async function requirePortalUser(
	roles?: PortalRole[],
): Promise<PortalUser> {
	const jar = await cookies()
	const name =
		process.env.NODE_ENV === "production" || jar.has("__Host-dawn-session") ?
			"__Host-dawn-session"
		:	"dawn-dev-session"
	const token = jar.get(name)?.value
	if (!token) redirect("/auth")

	const origin = process.env.AUTH_API_ORIGIN
	if (!origin) {
		// Standalone dev/preview mode: decode session token directly
		const standaloneUser = decodeSessionToken(token)
		if (!standaloneUser) {
			redirect("/auth")
		}
		if (roles && !roles.includes(standaloneUser.role)) {
			redirect("/portal")
		}
		return standaloneUser
	}

	const url = new URL("/auth/me", origin)
	if (
		url.protocol !== "https:" &&
		!(process.env.NODE_ENV !== "production" && url.hostname === "localhost")
	) {
		throw new Error("AUTH_API_ORIGIN must use HTTPS")
	}
	const response = await fetch(url, {
		headers: { Cookie: `${name}=${token}` },
		cache: "no-store",
		redirect: "error",
		signal: AbortSignal.timeout(10000),
	})
	if (response.status === 401) redirect("/auth")
	if (!response.ok) throw new Error("Authentication service is unavailable")
	const user: PortalUser = await response.json()
	if (
		!user.id ||
		!user.email ||
		!["ADMIN", "EDITOR", "CONTRIBUTOR"].includes(user.role)
	) {
		throw new Error("Invalid authentication response")
	}
	if (roles && !roles.includes(user.role)) redirect("/portal")
	return user
}
