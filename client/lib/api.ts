export class SessionExpiredError extends Error {}

export async function portalApi<T>(
	path: string,
	init: RequestInit = {},
): Promise<T> {
	if (!path.startsWith("/api/") || path.includes("\\") || path.includes("..")) {
		throw new Error("Invalid API path")
	}
	const headers = new Headers(init.headers)
	headers.set("Content-Type", "application/json")
	const response = await fetch(path, {
		...init,
		headers,
		credentials: "same-origin",
		cache: "no-store",
	})
	if (response.status === 401) {
		throw new SessionExpiredError("Your session has expired. Sign in again.")
	}
	if (response.status === 403)
		throw new Error("You do not have permission to perform this action.")
	if (!response.ok)
		throw new Error("The request could not be completed. Please try again.")
	return response.json() as Promise<T>
}
