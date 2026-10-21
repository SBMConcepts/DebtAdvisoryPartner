import { createHmac } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from '@jest/globals';
import {
  centsToZar,
  paystackSettings,
  verifyPaystackSignature,
  zarToCents,
} from './paystack-policy';

describe('Paystack policy', () => {
  const originalEnvironment = { ...process.env };

  beforeEach(() => {
    process.env.PUBLIC_ORIGIN = 'https://www.dawn-analytics.com';
    process.env.PAYSTACK_CALLBACK_URL =
      'https://www.dawn-analytics.com/payments/return';
    process.env.PAYSTACK_SECRET_KEY = 'test_secret_key';
  });

  afterAll(() => {
    process.env = originalEnvironment;
  });

  it('validates production settings and defaults to Paystack production API', () => {
    expect(paystackSettings()).toEqual({
      secretKey: 'test_secret_key',
      callbackUrl: 'https://www.dawn-analytics.com/payments/return',
      api: 'https://api.paystack.co',
    });
  });

  it('rejects a callback URL on a different origin', () => {
    process.env.PAYSTACK_CALLBACK_URL = 'https://attacker.example/return';
    expect(() => paystackSettings()).toThrow('Invalid Paystack callback URL');
  });

  it('converts ZAR to integer cents without floating-point rounding', () => {
    expect(zarToCents('1234.56')).toEqual({
      cents: 123456,
      amount: '1234.56',
    });
    expect(centsToZar(9999999999)).toBe('99999999.99');
  });

  it.each(['0', '-1.00', '12.345', 'not-an-amount', '100000000.00'])(
    'rejects invalid ZAR amount %s',
    (amount) => {
      expect(() => zarToCents(amount)).toThrow();
    },
  );

  it('accepts the exact Paystack HMAC-SHA512 signature only', () => {
    const rawBody = Buffer.from('{"event":"charge.success"}');
    const signature = createHmac('sha512', 'test_secret_key')
      .update(rawBody)
      .digest('hex');

    expect(verifyPaystackSignature(rawBody, signature, 'test_secret_key')).toBe(
      true,
    );
    expect(
      verifyPaystackSignature(
        rawBody,
        `${signature.slice(0, -2)}00`,
        'test_secret_key',
      ),
    ).toBe(false);
    expect(
      verifyPaystackSignature(undefined, signature, 'test_secret_key'),
    ).toBe(false);
  });
});
