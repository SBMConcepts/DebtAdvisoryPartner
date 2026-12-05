import {
  BadGatewayException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { db } from '../../../prisma/db';
import { PaymentsService } from './payments.service';

jest.mock('../../prisma/db', () => ({
  db: { transaction: jest.fn(), orm: { public: {} } },
}));

type Row = Record<string, unknown>;

describe('PaymentsService (Paystack)', () => {
  const secret = 'sk_test_fictional';
  const actor = {
    id: 'user-123',
    email: 'customer@example.com',
    role: 'CONTRIBUTOR' as const,
  };
  let service: PaymentsService;
  let payments: Row[];
  let audits: Row[];
  let fetchMock: jest.SpiedFunction<typeof fetch>;

  const sign = (body: string) =>
    createHmac('sha512', secret).update(body).digest('hex');
  const paystackResponse = (data: unknown, ok = true) =>
    new Response(JSON.stringify({ status: ok, data }), {
      status: ok ? 200 : 400,
      headers: { 'Content-Type': 'application/json' },
    });
  const matches = (row: Row, where: Row) =>
    Object.entries(where).every(([key, value]) => row[key] === value);

  beforeEach(() => {
    process.env.PUBLIC_ORIGIN = 'https://portal.example.com';
    process.env.PAYSTACK_CALLBACK_URL =
      'https://portal.example.com/payments/return';
    process.env.PAYSTACK_SECRET_KEY = secret;
    payments = [];
    audits = [];
    const Payment = {
      create: async (input: Row) => {
        if (
          payments.some(
            (row) =>
              row.idempotencyKey === input.idempotencyKey ||
              row.reference === input.reference,
          )
        ) {
          throw new Error('duplicate key value violates unique constraint');
        }
        const row: Row = {
          id: `payment-${payments.length + 1}`,
          caseId: null,
          gatewayRef: null,
          channel: null,
          paidAt: null,
          ...input,
        };
        payments.push(row);
        return row;
      },
      where: (where: Row) => {
        const first = async () => payments.find((row) => matches(row, where));
        return {
          first,
          forNoKeyUpdate: () => ({ first }),
          update: async (input: Row) => {
            const row = payments.find((candidate) => matches(candidate, where));
            return row && Object.assign(row, input);
          },
        };
      },
    };
    const orm = {
      public: {
        Payment,
        AuditLog: {
          create: async (input: Row) => {
            audits.push(input);
            return input;
          },
        },
      },
    };
    Object.assign(db, { orm });
    jest
      .mocked(db.transaction)
      .mockImplementation(async (callback) => callback({ orm } as never));
    fetchMock = jest.spyOn(globalThis, 'fetch');
    service = new PaymentsService();
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('persists a pending payment and initialises a ZAR transaction in cents', async () => {
    fetchMock.mockResolvedValue(
      paystackResponse({
        authorization_url: 'https://checkout.paystack.com/fictional',
        access_code: 'access-code',
        reference: 'ignored',
      }),
    );

    const result = await service.createCheckout(
      actor,
      { amount: '350.00', itemName: 'Monthly subscription' },
      'checkout-upgrade-001',
    );

    expect(result).toMatchObject({
      amount: '350.00',
      currency: 'ZAR',
      status: 'PENDING',
      authorizationUrl: 'https://checkout.paystack.com/fictional',
    });
    expect(payments[0]).toMatchObject({
      userId: actor.id,
      gateway: 'PAYSTACK',
      idempotencyKey: 'checkout-upgrade-001',
      gatewayRef: 'access-code',
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.paystack.co/transaction/initialize');
    expect(init?.headers).toMatchObject({ Authorization: `Bearer ${secret}` });
    expect(JSON.parse(String(init?.body))).toMatchObject({
      email: actor.email,
      amount: 35000,
      currency: 'ZAR',
      reference: result.reference,
      callback_url: 'https://www.dawn-analytics.com/payments/returnin',
    });
  });

  it('rejects a reused idempotency key, including when the insert loses the race', async () => {
    fetchMock.mockResolvedValue(
      paystackResponse({
        authorization_url: 'https://checkout.paystack.com/fictional',
        access_code: 'access-code',
        reference: 'ignored',
      }),
    );
    const input = { amount: '350.00', itemName: 'Monthly subscription' };
    await service.createCheckout(actor, input, 'checkout-upgrade-001');
    await expect(
      service.createCheckout(actor, input, 'checkout-upgrade-001'),
    ).rejects.toThrow(ConflictException);

    const existing = payments[0];
    const where = db.orm.public.Payment.where.bind(db.orm.public.Payment);
    // First lookup misses, the insert then collides with a concurrent writer.
    jest
      .spyOn(db.orm.public.Payment, 'where')
      .mockImplementationOnce(() => ({ first: async () => undefined }) as never)
      .mockImplementation(where);
    payments.length = 0;
    jest
      .spyOn(db.orm.public.Payment, 'create')
      .mockImplementationOnce(async () => {
        payments.push(existing);
        throw new Error('duplicate key value violates unique constraint');
      });
    await expect(
      service.createCheckout(actor, input, 'checkout-upgrade-001'),
    ).rejects.toThrow(ConflictException);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('marks the payment failed when Paystack cannot initialise it', async () => {
    fetchMock.mockRejectedValue(new Error('network down'));

    await expect(
      service.createCheckout(
        actor,
        { amount: '350.00', itemName: 'Monthly subscription' },
        'checkout-upgrade-002',
      ),
    ).rejects.toThrow(BadGatewayException);
    expect(payments[0]).toMatchObject({ status: 'FAILED' });
  });

  it('rejects webhooks without a valid signature', async () => {
    const body = Buffer.from('{"event":"charge.success","data":{}}');
    await expect(service.webhook(body, 'a'.repeat(128))).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(service.webhook(undefined, sign(''))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('settles a matching charge.success and ignores the replayed event', async () => {
    payments.push({
      id: 'payment-1',
      userId: actor.id,
      amount: '350.00',
      currency: 'ZAR',
      status: 'PENDING',
      reference: 'ref-1',
      gatewayRef: null,
      channel: null,
      paidAt: null,
    });
    const body = JSON.stringify({
      event: 'charge.success',
      data: {
        id: 987654,
        reference: 'ref-1',
        amount: 35000,
        currency: 'ZAR',
        status: 'success',
        channel: 'card',
        paid_at: '2026-10-22T08:00:00.000Z',
      },
    });

    await expect(
      service.webhook(Buffer.from(body), sign(body)),
    ).resolves.toEqual({ received: true });
    expect(payments[0]).toMatchObject({
      status: 'SUCCESS',
      gatewayRef: '987654',
      channel: 'card',
    });
    expect(String(payments[0].paidAt)).toBe('2026-10-22T08:00:00Z');
    expect(audits).toEqual([
      expect.objectContaining({ action: 'PAYMENT_SUCCEEDED' }),
    ]);

    await service.webhook(Buffer.from(body), sign(body));
    expect(audits).toHaveLength(1);
  });

  it('fails a charge whose amount or currency does not match the stored payment', async () => {
    payments.push({
      id: 'payment-1',
      userId: actor.id,
      amount: '350.00',
      currency: 'ZAR',
      status: 'PENDING',
      reference: 'ref-1',
    });
    const body = JSON.stringify({
      event: 'charge.success',
      data: {
        id: 1,
        reference: 'ref-1',
        amount: 100,
        currency: 'ZAR',
        status: 'success',
      },
    });

    await service.webhook(Buffer.from(body), sign(body));
    expect(payments[0]).toMatchObject({ status: 'FAILED', paidAt: null });
    expect(audits[0]).toMatchObject({
      action: 'PAYMENT_FAILED',
      metadata: expect.objectContaining({
        reason: 'amount_or_currency_mismatch',
        received: '1.00',
      }) as unknown,
    });
  });

  it('refunds only successful payments on refund.processed', async () => {
    payments.push(
      {
        id: 'payment-1',
        userId: actor.id,
        status: 'SUCCESS',
        reference: 'ref-1',
      },
      {
        id: 'payment-2',
        userId: actor.id,
        status: 'PENDING',
        reference: 'ref-2',
      },
    );
    for (const reference of ['ref-1', 'ref-2']) {
      const body = JSON.stringify({
        event: 'refund.processed',
        data: { transaction_reference: reference, status: 'processed' },
      });
      await service.webhook(Buffer.from(body), sign(body));
    }
    expect(payments.map((row) => row.status)).toEqual(['REFUNDED', 'PENDING']);
    expect(audits).toEqual([
      expect.objectContaining({ action: 'PAYMENT_REFUNDED' }),
    ]);
  });

  it('verifies pending payments with Paystack and hides other users’ payments', async () => {
    payments.push({
      id: 'payment-1',
      userId: actor.id,
      amount: '350.00',
      currency: 'ZAR',
      itemName: 'Monthly subscription',
      status: 'PENDING',
      reference: 'ref-1',
      gatewayRef: null,
      channel: null,
      paidAt: null,
    });
    fetchMock.mockResolvedValue(
      paystackResponse({
        id: 42,
        reference: 'ref-1',
        amount: 35000,
        currency: 'ZAR',
        status: 'success',
        channel: 'eft',
      }),
    );

    await expect(
      service.verify({ ...actor, id: 'someone-else' }, 'ref-1'),
    ).rejects.toThrow(NotFoundException);
    const result = await service.verify(actor, 'ref-1');
    expect(result).toMatchObject({ status: 'SUCCESS', channel: 'eft' });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.paystack.co/transaction/verify/ref-1',
    );

    fetchMock.mockClear();
    await service.verify(actor, 'ref-1');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
