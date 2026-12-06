import { ApiError } from "./api-error"

const attempts = new Map<string, { count: number; expires: number }>()

export function enforceRateLimit(request: Request, actorId?: string) {
	const now = Date.now()
	for (const [key, value] of attempts) {
		if (value.expires <= now) attempts.delete(key)
	}

	const ip =
		request.headers.get("cf-connecting-ip") ??
		request.headers.get("x-forwarded-for") ??
		"unknown"
	const key = actorId ?? ip.split(",")[0].trim()
	let attempt = attempts.get(key)
	if (!attempt) {
		if (attempts.size >= 10000) throw new ApiError("Try again later", 429)
		attempt = { count: 0, expires: now + 60_000 }
		attempts.set(key, attempt)
	}
	if (++attempt.count > 30) throw new ApiError("Try again later", 429)
}
