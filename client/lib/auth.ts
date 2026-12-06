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
	const name = authSettings(env).sessionCookie
	const token = jar.get(name)?.value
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
