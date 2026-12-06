import { proxyApiRequest } from "@/lib/api-proxy"
import { handlePortalApiRequest } from "@/lib/portal-api-handler"

export const dynamic = "force-dynamic"

async function routeHandler(request: Request): Promise<Response> {
	const origin = process.env.AUTH_API_ORIGIN?.trim()
	if (origin) {
		return proxyApiRequest(request)
	}
	if (process.env.NODE_ENV === "production") {
		return new Response("API origin is not configured", {
			status: 503,
			headers: { "Cache-Control": "no-store" },
		})
	}
	return handlePortalApiRequest(request)
}

export const GET = routeHandler
export const HEAD = routeHandler
export const POST = routeHandler
export const PUT = routeHandler
export const PATCH = routeHandler
export const DELETE = routeHandler
export const OPTIONS = routeHandler
