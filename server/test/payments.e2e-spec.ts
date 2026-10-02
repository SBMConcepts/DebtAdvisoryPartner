import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('PayFast checkout idempotency (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('creates only one checkout for concurrent requests sharing a key', async () => {
    const idempotencyKey = 'checkout-upgrade-001';
    const paymentPayload = {
      amount: '350.00',
      item_name: 'Premium Tier Monthly Subscription',
      merchant_id: '10000100',
    };

    const concurrentRequests = [
      request(app.getHttpServer())
        .post('/payments/payfast/checkout')
        .set('Authorization', 'Bearer premium-user-token')
        .set('X-Idempotency-Key', idempotencyKey)
        .send(paymentPayload),
      request(app.getHttpServer())
        .post('/payments/payfast/checkout')
        .set('Authorization', 'Bearer premium-user-token')
        .set('X-Idempotency-Key', idempotencyKey)
        .send(paymentPayload),
    ];

    const [responseOne, responseTwo] = await Promise.all(concurrentRequests);
    const statuses = [responseOne.status, responseTwo.status];

    expect(statuses).toContain(201);
    expect(statuses).toContain(409);
  });
});
