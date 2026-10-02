import {
  BadRequestException,
  Body,
  Controller,
  Headers,
  Post,
} from '@nestjs/common';
import { PaymentsService } from './payments.service';
import type { CheckoutRequest } from './payments.service';

@Controller('payments/payfast')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  createCheckout(
    @Body() checkoutRequest: CheckoutRequest,
    @Headers('x-idempotency-key') idempotencyKey?: string,
  ) {
    if (!idempotencyKey) {
      throw new BadRequestException('X-Idempotency-Key header is required');
    }

    return this.paymentsService.createCheckout(checkoutRequest, idempotencyKey);
  }
}
