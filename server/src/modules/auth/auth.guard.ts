import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { AuthService } from './auth.service';
import { authSettings, type AuthActor, type AuthRole } from './auth-policy';

export interface AuthRequest extends Request {
  actor: AuthActor;
}
export const Roles = (...roles: AuthRole[]) => SetMetadata('auth:roles', roles);
export const CurrentActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthRequest>().actor,
);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const settings = authSettings();
    request.actor = await this.auth.actor(
      request.cookies?.[settings.sessionCookie],
    );
    if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      if (
        request.get('origin') !== settings.origin ||
        !request.is('application/json')
      ) {
        throw new ForbiddenException('Invalid request origin or content type');
      }
    }
    const roles = this.reflector.getAllAndOverride<AuthRole[]>('auth:roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (roles && !roles.includes(request.actor.role))
      throw new ForbiddenException('Insufficient permissions');
    return true;
  }
}
