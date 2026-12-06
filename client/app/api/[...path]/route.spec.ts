/** @jest-environment node */

import { handlePortalApiRequest } from "@/lib/portal-api-handler"
import { proxyApiRequest } from "@/lib/api-proxy"
import { GET } from "./route"

jest.mock("@/lib/portal-api-handler", () => ({
	handlePortalApiRequest: jest.fn(),
}))
jest.mock("@/lib/api-proxy", () => ({
	proxyApiRequest: jest.fn(),
}))

class ResponseStub {
	readonly status: number
	readonly headers: { get(name: string): string | null }

	constructor(_body: unknown, init: { status?: number; headers?: Record<string, string> } = {}) {
		this.status = init.status ?? 200
		const headers = new Map(
			Object.entries(init.headers ?? {}).map(([name, value]) => [
				name.toLowerCase(),
				value,
			]),
		)
		this.headers = {
			get: (name) => headers.get(name.toLowerCase()) ?? null,
		}
	}
}

Object.defineProperty(globalThis, "Response", {
	configurable: true,
	value: ResponseStub,
})

const originalEnv = process.env
const mockHandlePortalApiRequest = handlePortalApiRequest as jest.Mock
const mockProxyApiRequest = proxyApiRequest as jest.Mock

describe("API route configuration", () => {
	beforeEach(() => {
		process.env = { ...originalEnv }
		jest.clearAllMocks()
		delete process.env.AUTH_API_ORIGIN
	})

	afterAll(() => {
		process.env = originalEnv
	})

	it("fails closed in production when the Nest API origin is missing", async () => {
		process.env = { ...process.env, NODE_ENV: "production" }

		const response = await GET({
			url: "https://www.dawn-analytics.com/api/auth/me",
			method: "GET",
		} as Request)

		expect(response.status).toBe(503)
		expect(response.headers.get("cache-control")).toBe("no-store")
		expect(handlePortalApiRequest).not.toHaveBeenCalled()
	})

	it("uses the local portal handler only outside production when no origin is set", async () => {
		process.env = { ...process.env, NODE_ENV: "development" }
		mockHandlePortalApiRequest.mockResolvedValue(new Response("local"))

		const response = await GET({
			url: "http://localhost:3001/api/auth/me",
			method: "GET",
		} as Request)

		expect(response.status).toBe(200)
		expect(handlePortalApiRequest).toHaveBeenCalledTimes(1)
	})

	it("proxies to Nest when an API origin is configured", async () => {
		process.env = {
			...process.env,
			NODE_ENV: "production",
			AUTH_API_ORIGIN: "https://api.example.test",
		}
		mockProxyApiRequest.mockResolvedValue(new Response("upstream"))

		const request = {
			url: "https://www.dawn-analytics.com/api/auth/me",
			method: "GET",
		} as Request
		const response = await GET(request)

		expect(response.status).toBe(200)
		expect(proxyApiRequest).toHaveBeenCalledWith(request)
		expect(handlePortalApiRequest).not.toHaveBeenCalled()
	})
})
