import {
  calculateConsolidationInstallment,
  type ConsolidationInstallmentInput,
} from '@dawn/financial-domain';
import { Injectable } from '@nestjs/common';

@Injectable()
export class CalculatorsService {
  calculateConsolidation(input: ConsolidationInstallmentInput) {
    return calculateConsolidationInstallment(input);
  }
}
