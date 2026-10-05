import { Injectable } from '@nestjs/common';
import {
  calculateConsolidationInstallment,
  type ConsolidationInstallmentInput,
} from './domain/consolidation-calculator';

@Injectable()
export class CalculatorsService {
  calculateConsolidation(input: ConsolidationInstallmentInput) {
    return calculateConsolidationInstallment(input);
  }
}
