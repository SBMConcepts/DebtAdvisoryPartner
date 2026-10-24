import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  // rawBody is required to verify Paystack webhook signatures.
  const app = await NestFactory.create(AppModule, { rawBody: true });
  app.use(cookieParser());

  // Enable CORS for client app origin
  app.enableCors({
    origin: process.env.PUBLIC_ORIGIN || true,
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  const port = process.env.PORT ? Number(process.env.PORT) : 3001;
  await app.listen(port, '0.0.0.0');
}
bootstrap().catch((error: unknown) => {
  console.error('Failed to start the server.', error);
  process.exitCode = 1;
});
