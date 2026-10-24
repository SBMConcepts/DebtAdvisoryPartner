import { proxyApiRequest } from "@/lib/api-proxy"
import { handlePortalApiRequest } from "@/lib/portal-api-handler"

export const dynamic = "force-dynamic"

async function routeHandler(request: Request): Promise<Response> {
	const origin = process.env.AUTH_API_ORIGIN
	if (origin && origin.trim().length > 0) {
		return proxyApiRequest(request)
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
