import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
// Import other modules here (e.g., EditorialModule, UsersModule)

@Module({
  imports: [
    AuthModule,
    // Add other feature modules here
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
