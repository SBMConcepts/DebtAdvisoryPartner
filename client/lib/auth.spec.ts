/** @jest-environment node */

jest.mock("server-only", () => ({}), { virtual: true })
jest.mock("next/headers", () => ({
	cookies: jest.fn(),
}))
jest.mock("next/navigation", () => ({
	redirect: jest.fn(),
}))

import { requirePortalUser } from "./auth"

const originalEnv = process.env

describe("requirePortalUser", () => {
	afterAll(() => {
		process.env = originalEnv
	})

	it("fails closed in production before reading a session when the Nest origin is missing", async () => {
		process.env = { ...process.env, NODE_ENV: "production" }
		delete process.env.AUTH_API_ORIGIN

		await expect(requirePortalUser()).rejects.toThrow(
			"AUTH_API_ORIGIN is not configured",
		)
	})
})
