import {
  Controller,
  Get,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthGuard, CurrentActor } from './auth.guard';
import { authSettings, type AuthActor } from './auth-policy';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('google/start')
  async start(@Query('returnTo') returnTo: unknown, @Res() response: Response) {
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

  @Get('google/callback')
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
    } catch {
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
