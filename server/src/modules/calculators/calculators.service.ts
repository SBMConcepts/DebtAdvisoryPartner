import { Injectable } from '@nestjs/common';
import {
  calculateConsolidationInstallment,
  type ConsolidationInstallmentInput,
} from '@dawn/financial-domain';

@Injectable()
export class CalculatorsService {
  calculateConsolidation(input: ConsolidationInstallmentInput) {
    return calculateConsolidationInstallment(input);
  }
}
