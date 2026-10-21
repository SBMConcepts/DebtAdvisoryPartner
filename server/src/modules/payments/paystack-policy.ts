import { BadRequestException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { Temporal } from 'temporal-polyfill';
import { parseZar, toZarString } from '@dawn/financial-domain';

export const PAYSTACK_API = 'https://api.paystack.co';

export type PaystackEvent =
  | { event: 'charge.success'; data: PaystackCharge }
  | { event: 'refund.processed'; data: PaystackRefund }
  | { event: string; data: unknown };

export interface PaystackCharge {
  id: number;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  channel?: string;
  paid_at?: string;
}

export interface PaystackRefund {
  transaction_reference: string;
  status: string;
}

export function paystackSettings() {
  const required = (name: string) => {
    const value = process.env[name];
    if (!value) throw new Error(`Missing payment setting: ${name}`);
    return value;
  };
  const origin = new URL(required('PUBLIC_ORIGIN'));
  const callback = new URL(required('PAYSTACK_CALLBACK_URL'));
  if (callback.origin !== origin.origin || callback.search || callback.hash) {
    throw new Error('Invalid Paystack callback URL');
  }
  return {
    secretKey: required('PAYSTACK_SECRET_KEY'),
    callbackUrl: callback.href,
    api: PAYSTACK_API,
  };
}

// Paystack amounts are integer minor units (cents for ZAR).
export function zarToCents(amount: string) {
  let value: ReturnType<typeof parseZar>;
  try {
    value = parseZar(amount);
  } catch {
    throw new BadRequestException('amount must be a positive ZAR amount');
  }
  if (value.isZero() || value.decimalPlaces() > 2 || value.gt('99999999.99')) {
    throw new BadRequestException('amount must be a positive ZAR amount');
  }
  return {
    cents: value.times(100).toNumber(),
    amount: toZarString(value),
  };
}

export function centsToZar(cents: number) {
  if (!Number.isSafeInteger(cents) || cents < 0)
    throw new BadRequestException('Paystack amount is invalid');
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, '0')}`;
}

// Paystack sends paid_at as ISO 8601; fall back to now if it is missing or malformed.
export function paidAtInstant(value: unknown) {
  if (typeof value === 'string') {
    try {
      return Temporal.Instant.from(value);
    } catch {
      // fall through
    }
  }
  return Temporal.Now.instant();
}

export function verifyPaystackSignature(
  rawBody: Buffer | undefined,
  signature: unknown,
  secretKey: string,
) {
  if (!rawBody || typeof signature !== 'string' || signature.length !== 128)
    return false;
  const expected = createHmac('sha512', secretKey).update(rawBody).digest();
  let provided: Buffer;
  try {
    provided = Buffer.from(signature, 'hex');
  } catch {
    return false;
  }
  return (
    provided.length === expected.length && timingSafeEqual(provided, expected)
  );
}

export function idempotencyKey(value: unknown) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{8,128}$/.test(value)) {
    throw new BadRequestException(
      'X-Idempotency-Key header is required (8-128 URL-safe characters)',
    );
  }
  return value;
}
