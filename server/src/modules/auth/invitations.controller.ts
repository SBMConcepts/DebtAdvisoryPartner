import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { IsEmail, MaxLength } from 'class-validator';
import type { Response } from 'express';
import { AuthGuard, CurrentActor, Roles } from './auth.guard';
import type { AuthActor } from './auth-policy';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { InvitationsService } from './invitations.service';

export class InviteContributorDto {
  @IsEmail()
  @MaxLength(254)
  email!: string; // Added '!' for strict property initialization
}

@Controller('auth/invitations')
@UseGuards(AuthGuard, AuthRateLimitGuard)
@Roles('ADMIN')
export class InvitationsController {
  constructor(private readonly invitations: InvitationsService) {}

  @Get()
  list(@Res({ passthrough: true }) response: Response) {
    response.setHeader('Cache-Control', 'no-store');
    return this.invitations.list();
  }

  @Post()
  create(
    @CurrentActor() actor: AuthActor,
    @Body() input: InviteContributorDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return this.invitations.create(actor.id, input.email);
  }

  @Post(':id/revoke')
  revoke(@CurrentActor() actor: AuthActor, @Param('id') id: string) {
    return this.invitations.revoke(actor.id, id);
  }
}
