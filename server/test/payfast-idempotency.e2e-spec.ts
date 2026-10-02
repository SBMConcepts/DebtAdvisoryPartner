import { randomUUID } from 'node:crypto';
import request from 'supertest';

const apiUrl = process.env.API_URL ?? 'http://localhost:3000/api/v1';
const premiumUserJwt = process.env.PREMIUM_USER_JWT;

(premiumUserJwt ? describe : describe.skip)(
  'PayFast checkout idempotency (e2e)',
  () => {
    it('accepts only one of two simultaneous submissions with the same idempotency key', async () => {
      const idempotencyKey = `idemp_test_${randomUUID()}`;
      const paymentPayload = {
        amount: '350.00',
        item_name: 'Premium Tier Monthly Subscription',
        merchant_id: '10000100',
      };

      const checkout = () =>
        request(apiUrl)
          .post('/payments/payfast/checkout')
          .set('Authorization', 'Bearer ' + premiumUserJwt)
          .set('X-Idempotency-Key', idempotencyKey)
          .send(paymentPayload);

      const responses = await Promise.all([checkout(), checkout()]);

      expect(responses.map(({ status }) => status).sort()).toEqual([201, 409]);
    });
  },
);
