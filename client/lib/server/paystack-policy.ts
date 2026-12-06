import { createHmac, timingSafeEqual } from "node:crypto"
import { Temporal } from "temporal-polyfill"
import { parseZar, toZarString } from "@dawn/financial-domain"
import type { RuntimeEnv } from "@/prisma/db"
import { badRequest } from "./api-error"

export const PAYSTACK_API = "https://api.paystack.co"

export type PaystackEvent =
	| { event: "charge.success"; data: PaystackCharge }
	| { event: "refund.processed"; data: PaystackRefund }
	| { event: string; data: unknown }

export interface PaystackCharge {
	id: number
	reference: string
	amount: number
	currency: string
	status: string
	channel?: string
	paid_at?: string
}

export interface PaystackRefund {
	transaction_reference: string
	status: string
}

export function paystackSettings(env: RuntimeEnv) {
	const secretKey = env.PAYSTACK_SECRET_KEY
	const callbackValue = env.PAYSTACK_CALLBACK_URL
	const originValue = env.PUBLIC_ORIGIN
	if (!secretKey || !callbackValue || !originValue) {
		throw new Error("Missing payment configuration")
	}
	const origin = new URL(originValue)
	const callback = new URL(callbackValue)
	if (callback.origin !== origin.origin || callback.search || callback.hash) {
		throw new Error("Invalid Paystack callback URL")
	}
	return {
		secretKey,
		callbackUrl: callback.href,
		api: PAYSTACK_API,
	}
}

export function zarToCents(amount: string) {
	let value: ReturnType<typeof parseZar>
	try {
		value = parseZar(amount)
	} catch {
		throw badRequest("amount must be a positive ZAR amount")
	}
	if (value.isZero() || value.decimalPlaces() > 2 || value.gt("99999999.99")) {
		throw badRequest("amount must be a positive ZAR amount")
	}
	return {
		cents: value.times(100).toNumber(),
		amount: toZarString(value),
	}
}

export function centsToZar(cents: number) {
	if (!Number.isSafeInteger(cents) || cents < 0) {
		throw badRequest("Paystack amount is invalid")
	}
	return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`
}

export function paidAtInstant(value: unknown) {
	if (typeof value === "string") {
		try {
			return Temporal.Instant.from(value)
		} catch {
			// Use the receipt time for malformed provider timestamps.
		}
	}
	return Temporal.Now.instant()
}

export function verifyPaystackSignature(
	rawBody: Uint8Array | undefined,
	signature: unknown,
	secretKey: string,
) {
	if (!rawBody || typeof signature !== "string" || !/^[a-fA-F0-9]{128}$/.test(signature)) {
		return false
	}
	const expected = createHmac("sha512", secretKey).update(rawBody).digest()
	const provided = Buffer.from(signature, "hex")
	return (
		provided.length === expected.length && timingSafeEqual(provided, expected)
	)
}

export function idempotencyKey(value: unknown) {
	if (typeof value !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(value)) {
		throw badRequest(
			"X-Idempotency-Key header is required (8-128 URL-safe characters)",
		)
	}
	return value
}
