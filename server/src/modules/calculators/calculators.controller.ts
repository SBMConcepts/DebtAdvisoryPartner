import { Body, Controller, Post } from '@nestjs/common';
import { CalculatorsService } from './calculators.service';

type ConsolidationCalculationRequest = {
  principal: string;
  annualRate: string;
  termMonths: number;
};

@Controller('calculators')
export class CalculatorsController {
  constructor(private readonly calculatorsService: CalculatorsService) {}

  @Post('consolidation')
  calculateConsolidation(@Body() request: ConsolidationCalculationRequest) {
    return this.calculatorsService.calculateConsolidation(request);
  }
}
