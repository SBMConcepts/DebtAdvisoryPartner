import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CalculatorsModule } from './modules/calculators/calculators.module';
import { PaymentsModule } from './modules/payments/payments.module';

@Module({
  imports: [CalculatorsModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
