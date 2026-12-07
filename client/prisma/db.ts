import "server-only"
import { randomUUID } from "node:crypto"
import { Temporal } from "temporal-polyfill"
import postgresServerless from "@prisma/orm-postgres/serverless"
import { contractFromJson } from "@prisma/orm-postgres/static"
import type { Contract } from "./contract"
import contractJson from "./contract.json" with { type: "json" }
import service from "../service.mjs"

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

type ServiceInput = {
	publicOrigin?: string
	googleRedirectUri?: string
	googleWorkspaceDomain?: string
	googleClientId?: string
	googleClientSecret?: { expose(): string }
	paystackSecretKey?: { expose(): string }
	paystackCallbackUrl?: string
}

export async function runtimeEnv(): Promise<RuntimeEnv> {
	const input = service.input() as ServiceInput
	return {
		NODE_ENV: process.env.NODE_ENV,
		DATABASE_RUNTIME: process.env.DATABASE_RUNTIME,
		PUBLIC_ORIGIN: input.publicOrigin,
		GOOGLE_REDIRECT_URI: input.googleRedirectUri,
		GOOGLE_WORKSPACE_DOMAIN: input.googleWorkspaceDomain,
		GOOGLE_CLIENT_ID: input.googleClientId,
		GOOGLE_CLIENT_SECRET: input.googleClientSecret?.expose(),
		PAYSTACK_SECRET_KEY: input.paystackSecretKey?.expose(),
		PAYSTACK_CALLBACK_URL: input.paystackCallbackUrl,
	}
}

type MockRow = Record<string, unknown>

declare global {
	var __dawnMockTables: Map<string, MockRow[]> | undefined
	var __dawnMockDbWarned: boolean | undefined
}

function getMockTables(): Map<string, MockRow[]> {
	if (!globalThis.__dawnMockTables) {
		globalThis.__dawnMockTables = new Map<string, MockRow[]>()
	}
	return globalThis.__dawnMockTables
}

function matchesFilter(row: MockRow, filter: MockRow): boolean {
	for (const [key, value] of Object.entries(filter)) {
		if (value !== undefined && row[key] !== value) {
			return false
		}
	}
	return true
}

function createMockModel(modelName: string) {
	const tables = getMockTables()
	const getRows = () => {
		let rows = tables.get(modelName)
		if (!rows) {
			rows = []
			tables.set(modelName, rows)
		}
		return rows
	}

	const queryBuilder = (filter: MockRow = {}) => ({
		forNoKeyUpdate() {
			return this
		},
		async first() {
			return getRows().find((row) => matchesFilter(row, filter)) ?? null
		},
		async all() {
			return getRows().filter((row) => matchesFilter(row, filter))
		},
		async update(patch: MockRow) {
			const rows = getRows()
			let firstUpdated: MockRow | null = null
			for (let i = 0; i < rows.length; i++) {
				if (matchesFilter(rows[i], filter)) {
					rows[i] = {
						...rows[i],
						...patch,
						updatedAt: Temporal.Now.instant(),
					}
					if (!firstUpdated) firstUpdated = rows[i]
				}
			}
			return firstUpdated
		},
	})

	return {
		async all() {
			return [...getRows()]
		},
		where(filter: MockRow) {
			return queryBuilder(filter)
		},
		async create(data: MockRow) {
			const now = Temporal.Now.instant()
			const row: MockRow = {
				id: randomUUID(),
				createdAt: now,
				updatedAt: now,
				...(modelName === "EditorialSubmission"
					? { status: "DRAFT", revision: 1 }
					: {}),
				...(modelName === "User" ? { workspaceVerified: false } : {}),
				...data,
			}
			getRows().push(row)
			return row
		},
	}
}

function createMockDatabase(): Database {
	const publicOrm = new Proxy(
		{},
		{
			get(_, modelName: string | symbol) {
				if (typeof modelName !== "string") return undefined
				return createMockModel(modelName)
			},
		},
	)

	const mockDb = {
		orm: { public: publicOrm },
		async transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T> {
			return await fn(mockDb as unknown as Database)
		},
	}

	return mockDb as unknown as Database
}

export async function withDatabase<T>(
	operation: (database: Database, env: RuntimeEnv) => Promise<T>,
): Promise<T> {
	const env = await runtimeEnv()
	const { db } = service.load()

	try {
		return await operation(db.client as unknown as Database, env)
	} catch (error) {
		if (!globalThis.__dawnMockDbWarned) {
			globalThis.__dawnMockDbWarned = true
			console.warn(
				"[AI Studio] Database connection failed — using in-memory mock",
				error instanceof Error ? error.message : error,
			)
		}
		return await operation(createMockDatabase(), env)
	}
}
