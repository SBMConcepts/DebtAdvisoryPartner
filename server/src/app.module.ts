import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CalculatorsModule } from './modules/calculators/calculators.module';
import { EditorialModule } from './modules/editorial/editorial.module';
import { PaymentsModule } from './modules/payments/payments.module';

@Module({
  imports: [CalculatorsModule, EditorialModule, PaymentsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
