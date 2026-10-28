import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // 1. Trust Cloudflare Proxy
  // Essential for rate-limiting (cf-connecting-ip) and Secure cookies
  app.set('trust proxy', 1);

  // 2. Cookie Parser
  // Required to read __Host-dawn-session and __Host-dawn-login cookies
  app.use(cookieParser());

  // 3. Global Validation
  // Enforces DTO rules (like your 43-character token regex in AuthController)
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // 4. Strict CORS for the Portal
  // Aligns with your authSettings().origin checks
  if (process.env.PUBLIC_ORIGIN) {
    app.enableCors({
      origin: process.env.PUBLIC_ORIGIN,
      credentials: true,
      methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    });
  }

  // Start the server (Cloudflare Workers/Pages often require dynamic ports)
  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Dawn Analytics API running on port ${port}`);
}
bootstrap();
