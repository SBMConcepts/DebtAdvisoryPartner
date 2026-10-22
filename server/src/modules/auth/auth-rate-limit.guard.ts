import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import type { AuthRequest } from './auth.guard';

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  private readonly attempts = new Map<
    string,
    { count: number; expires: number }
  >();

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthRequest>();
    const now = Date.now();
    for (const [key, value] of this.attempts) {
      if (value.expires <= now) this.attempts.delete(key);
    }
    const key = request.actor?.id ?? request.ip ?? 'unknown';
    let attempt = this.attempts.get(key);
    if (!attempt) {
      if (this.attempts.size >= 10000)
        throw new HttpException('Try again later', 429);
      attempt = { count: 0, expires: now + 60000 };
      this.attempts.set(key, attempt);
    }
    if (++attempt.count > 30) throw new HttpException('Try again later', 429);
    return true;
  }
}
