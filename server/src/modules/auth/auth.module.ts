import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthGuard } from './auth.guard';
import { AuthService } from './auth.service';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { InvitationsService } from './invitations.service';
import { InvitationsController } from './invitations.controller';

@Module({
  controllers: [AuthController, InvitationsController],
  providers: [AuthService, AuthGuard, AuthRateLimitGuard, InvitationsService],
  exports: [AuthService, AuthGuard],
})
export class AuthModule {}
