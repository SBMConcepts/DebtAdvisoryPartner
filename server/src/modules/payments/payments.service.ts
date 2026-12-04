import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Numeric } from '@prisma/orm-postgres/target/codec-types';
import { db } from '../../../prisma/db';
import type { AuthActor } from '../auth/auth-policy';
import {
  centsToZar,
  paidAtInstant,
  paystackSettings,
  verifyPaystackSignature,
  zarToCents,
  type PaystackCharge,
  type PaystackEvent,
  type PaystackRefund,
} from './paystack-policy';

export interface CheckoutInput {
  amount: string;
  itemName: string;
}

interface PaystackResponse<T> {
  status: boolean;
  message?: string;
  data?: T;
}

interface InitializeData {
  authorization_url: string;
  access_code: string;
  reference: string;
}

type PaymentRecord = Awaited<ReturnType<typeof db.orm.public.Payment.create>>;

const PENDING_FAILURE = new Set(['failed', 'abandoned', 'reversed']);

@Injectable()
export class PaymentsService {
  async createCheckout(actor: AuthActor, input: CheckoutInput, key: string) {
    const settings = paystackSettings();
    const { cents, amount } = zarToCents(input.amount);
    const conflict = () =>
      new ConflictException(
        'A checkout already exists for this idempotency key',
      );
    if (await db.orm.public.Payment.where({ idempotencyKey: key }).first())
      throw conflict();
    const reference = randomUUID();
    let payment: PaymentRecord;
    try {
      payment = await db.orm.public.Payment.create({
        userId: actor.id,
        amount: amount as Numeric<10, 2>,
        currency: 'ZAR',
        itemName: input.itemName,
        gateway: 'PAYSTACK',
        status: 'PENDING',
        reference,
        idempotencyKey: key,
      });
    } catch (error) {
      // Concurrent request won the unique race on idempotencyKey.
      if (await db.orm.public.Payment.where({ idempotencyKey: key }).first())
        throw conflict();
      throw error;
    }
    const result = await this.paystack<InitializeData>(
      settings,
      '/transaction/initialize',
      {
        method: 'POST',
        body: JSON.stringify({
          email: actor.email,
          amount: cents,
          currency: 'ZAR',
          reference,
          callback_url: settings.callbackUrl,
          metadata: { paymentId: payment.id, itemName: input.itemName },
        }),
      },
    );
    if (!result) {
      await db.orm.public.Payment.where({ id: payment.id }).update({
        status: 'FAILED',
      });
      throw new BadGatewayException('Payment provider is unavailable');
    }
    await db.orm.public.Payment.where({ id: payment.id }).update({
      gatewayRef: result.access_code,
    });
    return {
      ...this.view(payment),
      authorizationUrl: result.authorization_url,
      accessCode: result.access_code,
    };
  }

  async verify(actor: AuthActor, reference: string) {
    const payment = await db.orm.public.Payment.where({
      reference,
      userId: actor.id,
    }).first();
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.status !== 'PENDING') return this.view(payment);
    const charge = await this.paystack<PaystackCharge>(
      paystackSettings(),
      `/transaction/verify/${encodeURIComponent(reference)}`,
      { method: 'GET' },
    );
    if (!charge)
      throw new BadGatewayException('Payment provider is unavailable');
    return this.view(await this.settle(payment.id, charge));
  }

  async webhook(rawBody: Buffer | undefined, signature: unknown) {
    const settings = paystackSettings();
    if (!verifyPaystackSignature(rawBody, signature, settings.secretKey))
      throw new UnauthorizedException('Invalid webhook signature');
    let event: PaystackEvent;
    try {
      event = JSON.parse(rawBody!.toString('utf8')) as PaystackEvent;
    } catch {
      throw new BadRequestException('Invalid webhook payload');
    }
    if (event.event === 'charge.success') {
      const charge = event.data as PaystackCharge;
      const payment = await db.orm.public.Payment.where({
        reference: charge.reference,
      }).first();
      if (payment) await this.settle(payment.id, charge);
    } else if (event.event === 'refund.processed') {
      const refund = event.data as PaystackRefund;
      await db.transaction(async (transaction) => {
        const payment = await transaction.orm.public.Payment.where({
          reference: refund.transaction_reference,
        })
          .forNoKeyUpdate()
          .first();
        if (!payment || payment.status !== 'SUCCESS') return;
        await transaction.orm.public.Payment.where({ id: payment.id }).update({
          status: 'REFUNDED',
        });
        await transaction.orm.public.AuditLog.create({
          actorId: payment.userId,
          action: 'PAYMENT_REFUNDED',
          entity: 'Payment',
          entityId: payment.id,
        });
      });
    }
    return { received: true };
  }

  private async settle(paymentId: string, charge: PaystackCharge) {
    return db.transaction(async (transaction) => {
      const payment = await transaction.orm.public.Payment.where({
        id: paymentId,
      })
        .forNoKeyUpdate()
        .first();
      if (!payment) throw new NotFoundException('Payment not found');
      if (payment.status !== 'PENDING') return payment;
      const expected = zarToCents(String(payment.amount)).cents;
      const matches =
        charge.amount === expected && charge.currency === payment.currency;
      let status: 'SUCCESS' | 'FAILED' | undefined;
      if (charge.status === 'success') status = matches ? 'SUCCESS' : 'FAILED';
      else if (PENDING_FAILURE.has(charge.status)) status = 'FAILED';
      if (!status) return payment;
      await transaction.orm.public.Payment.where({ id: payment.id }).update({
        status,
        gatewayRef: String(charge.id),
        channel: charge.channel ?? null,
        paidAt: status === 'SUCCESS' ? paidAtInstant(charge.paid_at) : null,
      });
      await transaction.orm.public.AuditLog.create({
        actorId: payment.userId,
        action: status === 'SUCCESS' ? 'PAYMENT_SUCCEEDED' : 'PAYMENT_FAILED',
        entity: 'Payment',
        entityId: payment.id,
        metadata: matches
          ? { gatewayRef: String(charge.id), channel: charge.channel ?? null }
          : {
              gatewayRef: String(charge.id),
              reason: 'amount_or_currency_mismatch',
              received: centsToZar(charge.amount),
              receivedCurrency: charge.currency,
            },
      });
      const updated = await transaction.orm.public.Payment.where({
        id: payment.id,
      }).first();
      return updated ?? payment;
    });
  }

  private async paystack<T>(
    settings: ReturnType<typeof paystackSettings>,
    path: string,
    init: { method: 'GET' | 'POST'; body?: string },
  ): Promise<T | undefined> {
    let response: Response;
    try {
      response = await fetch(`${settings.api}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${settings.secretKey}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      return undefined;
    }
    const body = (await response.json().catch(() => undefined)) as
      PaystackResponse<T> | undefined;
    if (!response.ok || !body?.status || !body.data) return undefined;
    return body.data;
  }

  private view(payment: PaymentRecord) {
    return {
      id: payment.id,
      reference: payment.reference,
      amount: String(payment.amount),
      currency: payment.currency,
      itemName: payment.itemName,
      status: payment.status,
      channel: payment.channel,
      paidAt: payment.paidAt?.toString() ?? null,
    };
  }
}
