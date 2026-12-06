import "server-only"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { authSettings, type AuthRole } from "./server/auth-policy"
import { AuthService } from "./server/auth-service"
import { runtimeEnv, withDatabase } from "@/prisma/db"
import { ApiError } from "./server/api-error"

export type PortalRole = AuthRole
export type PortalUser = { id: string; email: string; role: PortalRole }

export async function requirePortalUser(
	roles?: PortalRole[],
): Promise<PortalUser> {
	const jar = await cookies()
	const env = await runtimeEnv()
	let name =
		env.NODE_ENV === "production" ? "__Host-dawn-session" : "dawn-dev-session"
	try {
		name = authSettings(env).sessionCookie
	} catch {
		// Fall back to default session cookie name when OAuth settings are unconfigured
	}
	const token = jar.get(name)?.value ?? jar.get("dawn-dev-session")?.value
	if (!token) redirect("/auth")

	let user: PortalUser
	try {
		user = await withDatabase((database) =>
			new AuthService(database, env).actor(token),
		)
	} catch (error) {
		if (error instanceof ApiError) {
			redirect("/auth")
		}
		throw error
	}
	if (roles && !roles.includes(user.role)) redirect("/portal")
	return user
}
