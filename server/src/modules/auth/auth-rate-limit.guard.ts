import {
  CanActivate,
  ExecutionContext,
  HttpException,
  Injectable,
} from '@nestjs/common';
import type { AuthRequest } from './auth.guard';

@Injectable()
export class AuthRateLimitGuard implements CanActivate {
  // NOTE: For true distributed edge rate-limiting on Cloudflare,
  // transition this Map to Cloudflare KV or a Durable Object in the future.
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

    // Prioritize Cloudflare's connecting IP over standard request.ip
    const clientIp =
      request.headers['cf-connecting-ip'] ??
      request.headers['x-forwarded-for'] ??
      request.ip ??
      'unknown';

    const key =
      request.actor?.id ?? (Array.isArray(clientIp) ? clientIp[0] : clientIp);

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
