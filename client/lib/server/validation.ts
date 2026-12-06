import { badRequest } from "./api-error"

export function objectBody(
	value: unknown,
	allowedKeys: readonly string[],
): Record<string, unknown> {
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw badRequest("Request body must be an object")
	}
	const body = value as Record<string, unknown>
	const unknown = Object.keys(body).filter((key) => !allowedKeys.includes(key))
	if (unknown.length) {
		throw badRequest(`Property ${unknown[0]} should not exist`)
	}
	return body
}

export async function jsonBody(
	request: Request,
	allowedKeys: readonly string[],
): Promise<Record<string, unknown>> {
	let value: unknown
	try {
		value = await request.json()
	} catch {
		throw badRequest("Invalid JSON body")
	}
	return objectBody(value, allowedKeys)
}

export function stringField(
	value: unknown,
	name: string,
	min: number,
	max: number,
): string {
	if (typeof value !== "string" || value.length < min || value.length > max) {
		throw badRequest(`${name} must be a string between ${min} and ${max} characters`)
	}
	return value
}

export function enumField<T extends string>(
	value: unknown,
	values: readonly T[],
	name: string,
): T {
	const selected = values.find((candidate) => candidate === value)
	if (selected === undefined) {
		throw badRequest(`${name} must be one of: ${values.join(", ")}`)
	}
	return selected
}

export function positiveInteger(value: unknown, name: string): number {
	if (typeof value !== "number" || !Number.isInteger(value) || value < 1) {
		throw badRequest(`${name} must be a positive integer`)
	}
	return value
}

export function emailField(value: unknown): string {
	const email = stringField(value, "email", 1, 254)
	if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		throw badRequest("email must be an email")
	}
	return email
}
