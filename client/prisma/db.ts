import "server-only"
import { getCloudflareContext } from "@opennextjs/cloudflare"
import postgresServerless from "@prisma/orm-postgres/serverless"
import { contractFromJson } from "@prisma/orm-postgres/static"
import type { Contract } from "./schema"
import contractJson from "./schema.json" with { type: "json" }

export const contract = contractFromJson<Contract>(contractJson)
const postgres = postgresServerless({ contract })

export type Database = Awaited<ReturnType<typeof postgres.connect>>

export type RuntimeEnv = {
	NODE_ENV?: string
	DATABASE_RUNTIME?: string
	DATABASE_URL?: string
	DATABASE?: { connectionString: string }
	PUBLIC_ORIGIN?: string
	GOOGLE_REDIRECT_URI?: string
	GOOGLE_WORKSPACE_DOMAIN?: string
	GOOGLE_CLIENT_ID?: string
	GOOGLE_CLIENT_SECRET?: string
	PAYSTACK_SECRET_KEY?: string
	PAYSTACK_CALLBACK_URL?: string
}

export async function runtimeEnv(): Promise<RuntimeEnv> {
	if (
		process.env.NODE_ENV !== "production" ||
		process.env.DATABASE_RUNTIME === "node"
	) {
		return process.env
	}
	const { env } = await getCloudflareContext({ async: true })
	return { ...env, NODE_ENV: "production" }
}

export async function withDatabase<T>(
	operation: (database: Database, env: RuntimeEnv) => Promise<T>,
): Promise<T> {
	const env = await runtimeEnv()
	const url =
		env.NODE_ENV !== "production" || env.DATABASE_RUNTIME === "node"
			? env.DATABASE_URL
			: env.DATABASE?.connectionString
	if (!url) {
		throw new Error(
			"Database is not configured; provide DATABASE Hyperdrive binding or DATABASE_URL for Node.js.",
		)
	}

	await using database = await postgres.connect({ url })
	return await operation(database, env)
}
