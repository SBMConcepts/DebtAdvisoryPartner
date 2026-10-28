import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  UseGuards,
  type RawBodyRequest,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { IsString, Length, Matches } from 'class-validator';
import { AuthGuard, CurrentActor } from '../auth/auth.guard';
import type { AuthActor } from '../auth/auth-policy';
import { idempotencyKey } from './paystack-policy';
import { PaymentsService } from './payments.service';

export class CheckoutDto {
  @Matches(/^\d{1,8}(?:\.\d{1,2})?$/)
  amount!: string;

  @IsString()
  @Length(1, 120)
  itemName!: string;
}

@Controller('payments/paystack')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('checkout')
  @UseGuards(AuthGuard)
  checkout(
    @CurrentActor() actor: AuthActor,
    @Body() input: CheckoutDto,
    @Headers('x-idempotency-key') key: string | undefined, // Fixed from unknown
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.payments.createCheckout(actor, input, idempotencyKey(key));
  }

  @Get('transactions/:reference')
  @UseGuards(AuthGuard)
  verify(
    @CurrentActor() actor: AuthActor,
    @Param('reference', ParseUUIDPipe) reference: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.payments.verify(actor, reference);
  }

  // Called by Paystack, not the browser: authenticated by HMAC, not session.
  @Post('webhook')
  @HttpCode(200)
  webhook(
    @Req() request: RawBodyRequest<Request>,
    @Headers('x-paystack-signature') signature: string | undefined, // Fixed from unknown
  ) {
    return this.payments.webhook(request.rawBody, signature);
  }
}
