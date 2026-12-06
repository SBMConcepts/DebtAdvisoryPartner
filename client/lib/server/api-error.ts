export class ApiError extends Error {
	constructor(
		message: string,
		public readonly status: number,
	) {
		super(message)
		this.name = "ApiError"
	}
}

export const badRequest = (message: string) => new ApiError(message, 400)
export const unauthorized = (message = "Sign in required") =>
	new ApiError(message, 401)
export const forbidden = (message: string) => new ApiError(message, 403)
export const notFound = (message: string) => new ApiError(message, 404)
export const conflict = (message: string) => new ApiError(message, 409)
