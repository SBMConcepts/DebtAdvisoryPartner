import {
  Controller,
  Body,
  ForbiddenException,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { Matches } from 'class-validator';
import { AuthRateLimitGuard } from './auth-rate-limit.guard';
import { AuthService } from './auth.service';
import { AuthGuard, CurrentActor } from './auth.guard';
import { authSettings, type AuthActor } from './auth-policy';

export class InvitedLoginDto {
  @Matches(/^[a-zA-Z0-9_-]{43}$/)
  token!: string; // Added '!' for strict property initialization
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('google/start')
  @UseGuards(AuthRateLimitGuard)
  async start(@Query('returnTo') returnTo: string, @Res() response: Response) {
    response.setHeader('Cache-Control', 'no-store');
    const settings = authSettings();
    const login = await this.auth.start(returnTo);
    response.cookie(settings.loginCookie, login.browser, {
      httpOnly: true,
      secure: settings.secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 10 * 60 * 1000,
    });
    response.redirect(login.url);
  }

  @Post('google/start-invited')
  @UseGuards(AuthRateLimitGuard)
  async invitedStart(
    @Body() input: InvitedLoginDto,
    @Req() request: Request,
    @Res() response: Response,
  ) {
    const settings = authSettings();
    if (
      request.get('origin') !== settings.origin ||
      !request.is('application/json')
    ) {
      throw new ForbiddenException('Invalid request origin or content type');
    }
    const login = await this.auth.start('/portal', input.token);
    response.setHeader('Cache-Control', 'no-store');
    response.cookie(settings.loginCookie, login.browser, {
      httpOnly: true,
      secure: settings.secure,
      sameSite: 'lax',
      path: '/',
      maxAge: 10 * 60 * 1000,
    });
    response.json({ url: login.url });
  }

  @Get('google/callback')
  @UseGuards(AuthRateLimitGuard)
  async callback(@Req() request: Request, @Res() response: Response) {
    const settings = authSettings();
    response.setHeader('Cache-Control', 'no-store');
    response.clearCookie(settings.loginCookie, {
      httpOnly: true,
      secure: settings.secure,
      sameSite: 'lax',
      path: '/',
    });
    try {
      const url = new URL(settings.redirect);
      url.search = new URL(request.originalUrl, settings.origin).search;
      const previousSession: unknown =
        request.cookies?.[settings.sessionCookie];
      const session = await this.auth.callback(
        url,
        request.cookies?.[settings.loginCookie],
        typeof previousSession === 'string' ? previousSession : undefined,
      );
      response.cookie(settings.sessionCookie, session.token, {
        httpOnly: true,
        secure: settings.secure,
        sameSite: 'lax',
        path: '/',
        expires: session.expiresAt,
      });
      response.redirect(session.returnTo);
    } catch (error) {
      // Clean up session cookie on failed auth attempt
      response.clearCookie(settings.sessionCookie, {
        httpOnly: true,
        secure: settings.secure,
        sameSite: 'lax',
        path: '/',
      });
      response.redirect('/auth?error=signin_failed');
    }
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(
    @CurrentActor() actor: AuthActor,
    @Res({ passthrough: true }) response: Response,
  ) {
    response.setHeader('Cache-Control', 'no-store');
    return actor;
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const settings = authSettings();
    await this.auth.logout(request.cookies[settings.sessionCookie] as string);
    response.setHeader('Cache-Control', 'no-store');
    response.clearCookie(settings.sessionCookie, {
      httpOnly: true,
      secure: settings.secure,
      sameSite: 'lax',
      path: '/',
    });
    return { signedOut: true };
  }
}
