export class SessionExpiredError extends Error {}

export class PortalApiError extends Error {
	constructor(
		message: string,
		public readonly status: number,
	) {
		super(message)
	}
}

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
	if (response.status === 409)
		throw new PortalApiError(
			"This item already exists or has changed. Refresh its status before trying again; your edits have been kept.",
			409,
		)
	if (response.status === 400)
		throw new PortalApiError("Check the entered values and try again.", 400)
	if (!response.ok)
		throw new Error("The request could not be completed. Please try again.")
	return response.json() as Promise<T>
}
