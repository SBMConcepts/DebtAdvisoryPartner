export async function proxyApiRequest(request: Request): Promise<Response> {
	const origin = process.env.AUTH_API_ORIGIN?.trim()
	if (!origin)
		return new Response("API origin is not configured", { status: 503 })

	const incoming = new URL(request.url)
	let upstream: URL
	try {
		upstream = new URL(origin)
	} catch {
		return new Response("Invalid API origin", { status: 503 })
	}
	if (
		upstream.origin === incoming.origin ||
		upstream.hostname === "www.dawn-analytics.com" ||
		upstream.hostname === "dawn-analytics.com" ||
		upstream.username ||
		upstream.password ||
		upstream.pathname !== "/" ||
		upstream.search ||
		upstream.hash ||
		(upstream.protocol !== "https:" &&
			!(
				process.env.NODE_ENV !== "production" &&
				upstream.protocol === "http:" &&
				upstream.hostname === "localhost"
			))
	) {
		return new Response("Invalid API origin", { status: 503 })
	}
	upstream.pathname = incoming.pathname.slice("/api".length)
	upstream.search = incoming.search
	const headers = new Headers()
	for (const name of ["accept", "content-type", "cookie", "origin"]) {
		const value = request.headers.get(name)
		if (value) headers.set(name, value)
	}
	try {
		const response = await fetch(upstream, {
			method: request.method,
			headers,
			body:
				["GET", "HEAD"].includes(request.method) ? undefined : (
					await request.arrayBuffer()
				),
			redirect: "manual",
			cache: "no-store",
			signal: AbortSignal.timeout(15000),
		})
		const outgoing = new Headers()
		for (const name of ["content-type", "location", "www-authenticate"]) {
			const value = response.headers.get(name)
			if (value) outgoing.set(name, value)
		}
		for (const cookie of response.headers.getSetCookie()) {
			outgoing.append("set-cookie", cookie)
		}
		outgoing.set("Cache-Control", "no-store")
		return new Response(response.body, {
			status: response.status,
			headers: outgoing,
		})
	} catch {
		return new Response("API is unavailable", {
			status: 502,
			headers: { "Cache-Control": "no-store" },
		})
	}
}
