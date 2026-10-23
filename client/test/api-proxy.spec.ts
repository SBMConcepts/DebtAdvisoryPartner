/** @jest-environment node */
import { proxyApiRequest } from "@/lib/api-proxy"

describe("same-origin API proxy", () => {
	const originalOrigin = process.env.AUTH_API_ORIGIN
	const originalFetch = global.fetch
	const fetchMock = jest.fn()

	beforeEach(() => {
		process.env.AUTH_API_ORIGIN = "https://api.example.test"
		global.fetch = fetchMock
		fetchMock.mockReset()
	})

	afterEach(() => {
		global.fetch = originalFetch
		if (originalOrigin === undefined) delete process.env.AUTH_API_ORIGIN
		else process.env.AUTH_API_ORIGIN = originalOrigin
	})

	it("preserves OAuth queries, redirects, and separate session cookies", async () => {
		const headers = new Headers({ location: "/portal" })
		headers.append("set-cookie", "login=; Max-Age=0; Path=/; HttpOnly")
		headers.append("set-cookie", "session=token; Path=/; HttpOnly; Secure")
		fetchMock.mockResolvedValue(new Response(null, { status: 302, headers }))
		const response = await proxyApiRequest(
			new Request(
				"https://www.dawn-analytics.com/api/auth/google/callback?code=abc&state=xyz",
				{
					headers: {
						cookie: "login=browser",
						"x-forwarded-host": "attacker.example",
					},
				},
			),
		)
		const [url, options] = fetchMock.mock.calls[0]
		expect(url.href).toBe(
			"https://api.example.test/auth/google/callback?code=abc&state=xyz",
		)
		expect(options.redirect).toBe("manual")
		expect(options.headers.get("cookie")).toBe("login=browser")
		expect(options.headers.has("x-forwarded-host")).toBe(false)
		expect(response.status).toBe(302)
		expect(response.headers.get("location")).toBe("/portal")
		expect(response.headers.getSetCookie()).toHaveLength(2)
		expect(response.headers.get("cache-control")).toBe("no-store")
	})

	it("preserves authenticated JSON writes and the original Origin", async () => {
		fetchMock.mockResolvedValue(new Response('{"signedOut":true}'))
		await proxyApiRequest(
			new Request("https://www.dawn-analytics.com/api/auth/logout", {
				method: "POST",
				headers: {
					"content-type": "application/json",
					origin: "https://www.dawn-analytics.com",
				},
				body: "{}",
			}),
		)
		const options = fetchMock.mock.calls[0][1]
		expect(options.method).toBe("POST")
		expect(Buffer.from(options.body).toString()).toBe("{}")
		expect(options.headers.get("origin")).toBe("https://www.dawn-analytics.com")
	})

	it.each([
		"https://api.example.test/path",
		"https://www.dawn-analytics.com",
		"https://www.dawn-analytics.com/api",
		"http://www.dawn-analytics.com",
		"not-a-url",
	])("rejects unsafe or looping origin %s", async (origin) => {
		process.env.AUTH_API_ORIGIN = origin
		const response = await proxyApiRequest(
			new Request("https://www.dawn-analytics.com/api/auth/me"),
		)
		expect(response.status).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
	})

	it("fails closed when the backend is not configured", async () => {
		delete process.env.AUTH_API_ORIGIN
		expect(
			(
				await proxyApiRequest(
					new Request("https://www.dawn-analytics.com/api/auth/me"),
				)
			).status,
		).toBe(503)
		expect(fetchMock).not.toHaveBeenCalled()
	})

	it("returns a generic error when the backend is unavailable", async () => {
		fetchMock.mockRejectedValue(new Error("private backend details"))
		const response = await proxyApiRequest(
			new Request("https://www.dawn-analytics.com/api/auth/me"),
		)
		expect(response.status).toBe(502)
		expect(await response.text()).toBe("API is unavailable")
	})
})
