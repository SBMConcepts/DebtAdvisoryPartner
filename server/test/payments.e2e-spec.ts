import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Request } from 'express';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AuthGuard } from '../src/modules/auth/auth.guard';
import { PaymentsController } from '../src/modules/payments/payments.controller';
import { PaymentsService } from '../src/modules/payments/payments.service';

jest.mock('../src/modules/auth/auth.guard', () => {
  const common =
    jest.requireActual<typeof import('@nestjs/common')>('@nestjs/common');
  return {
    AuthGuard: class AuthGuard {},
    CurrentActor: common.createParamDecorator(() => ({
      id: 'user-123',
      email: 'customer@example.com',
      role: 'CONTRIBUTOR',
    })),
  };
});
jest.mock('../src/prisma/db', () => ({ db: {} }));

describe('Paystack payments HTTP contract (e2e)', () => {
  let app: INestApplication<App>;
  const createCheckout = jest.fn();
  const verify = jest.fn();
  const webhook = jest.fn();

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [PaymentsController],
      providers: [
        {
          provide: PaymentsService,
          useValue: { createCheckout, verify, webhook },
        },
        {
          provide: AuthGuard,
          useValue: {
            canActivate: (context: {
              switchToHttp: () => {
                getRequest: () => Request & { actor?: object };
              };
            }) => {
              context.switchToHttp().getRequest().actor = {
                id: 'user-123',
                email: 'customer@example.com',
                role: 'CONTRIBUTOR',
              };
              return true;
            },
          },
        },
      ],
    }).compile();
    app = moduleFixture.createNestApplication({ rawBody: true });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    createCheckout.mockReset().mockResolvedValue({
      reference: '5ff4f3d0-e24b-4c73-9e2e-4b08b16c7881',
      amount: '350.00',
      currency: 'ZAR',
      status: 'PENDING',
      authorizationUrl: 'https://checkout.paystack.com/example',
    });
    verify.mockReset().mockResolvedValue({ status: 'SUCCESS' });
    webhook.mockReset().mockResolvedValue({ received: true });
  });

  afterAll(async () => {
    await app.close();
  });

  it('requires a valid idempotency key and checkout amount', async () => {
    await request(app.getHttpServer())
      .post('/payments/paystack/checkout')
      .send({ amount: '350.00', itemName: 'Monthly subscription' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/payments/paystack/checkout')
      .set('X-Idempotency-Key', 'bad')
      .send({ amount: '-1', itemName: 'Monthly subscription' })
      .expect(400);

    expect(createCheckout).not.toHaveBeenCalled();
  });

  it('creates an authenticated checkout with validated input', async () => {
    const response = await request(app.getHttpServer())
      .post('/payments/paystack/checkout')
      .set('X-Idempotency-Key', 'checkout-upgrade-001')
      .send({ amount: '350.00', itemName: 'Monthly subscription' })
      .expect(201);

    expect(response.body).toMatchObject({
      authorizationUrl: 'https://checkout.paystack.com/example',
    });
    expect(createCheckout).toHaveBeenCalledWith(
      {
        id: 'user-123',
        email: 'customer@example.com',
        role: 'CONTRIBUTOR',
      },
      { amount: '350.00', itemName: 'Monthly subscription' },
      'checkout-upgrade-001',
    );
  });

  it('passes the original request body and signature to the webhook handler', async () => {
    const rawBody = '{"event":"charge.success","data":{}}';
    await request(app.getHttpServer())
      .post('/payments/paystack/webhook')
      .set('X-Paystack-Signature', 'a'.repeat(128))
      .set('Content-Type', 'application/json')
      .send(rawBody)
      .expect(200);

    const [receivedRawBody, signature] = webhook.mock.calls[0] as [
      Buffer,
      string,
    ];
    expect(receivedRawBody.toString('utf8')).toBe(rawBody);
    expect(signature).toBe('a'.repeat(128));
  });
});
