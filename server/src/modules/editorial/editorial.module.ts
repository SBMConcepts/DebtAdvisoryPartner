import { Module } from '@nestjs/common';
import { EditorialService } from './editorial.service';
import { AuthModule } from '../auth/auth.module';
import { EditorialController } from './editorial.controller';

@Module({
  imports: [AuthModule],
  controllers: [EditorialController],
  providers: [EditorialService],
  exports: [EditorialService],
})
export class EditorialModule {}
