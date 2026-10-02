import { ConflictException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export interface CheckoutRequest {
  amount: string;
  item_name: string;
  merchant_id: string;
}

@Injectable()
export class PaymentsService {
  private readonly checkoutKeys = new Set<string>();

  createCheckout(checkoutRequest: CheckoutRequest, idempotencyKey: string) {
    if (this.checkoutKeys.has(idempotencyKey)) {
      throw new ConflictException(
        'A checkout already exists for this idempotency key',
      );
    }

    this.checkoutKeys.add(idempotencyKey);

    return {
      reference: randomUUID(),
      amount: checkoutRequest.amount,
      itemName: checkoutRequest.item_name,
      merchantId: checkoutRequest.merchant_id,
      status: 'PENDING',
    };
  }
}
