import Decimal from 'decimal.js';
import { parseZar, toZarString } from './money';

export type ConsolidationInstallmentInput = {
  principal: string;
  annualRate: string;
  termMonths: number;
};

export type ConsolidationInstallmentResult = {
  principal: string;
  monthlyInstallment: string;
  totalRepayment: string;
};

function parseAnnualRate(value: string): Decimal {
  let rate: Decimal;

  try {
    rate = new Decimal(value);
  } catch {
    throw new RangeError(
      'annualRate must be a non-negative finite decimal rate',
    );
  }

  if (!rate.isFinite() || rate.isNegative()) {
    throw new RangeError(
      'annualRate must be a non-negative finite decimal rate',
    );
  }

  return rate;
}

function assertTermMonths(termMonths: number): void {
  if (!Number.isSafeInteger(termMonths) || termMonths < 1) {
    throw new RangeError('termMonths must be a positive whole number');
  }
}

export function calculateConsolidationInstallment(
  input: ConsolidationInstallmentInput,
): ConsolidationInstallmentResult {
  const principal = parseZar(input.principal, 'principal');
  const annualRate = parseAnnualRate(input.annualRate);
  assertTermMonths(input.termMonths);

  const monthlyRate = annualRate.div(100).div(12);
  const monthlyInstallment = monthlyRate.isZero()
    ? principal.div(input.termMonths)
    : principal
        .times(monthlyRate)
        .div(new Decimal(1).minus(monthlyRate.plus(1).pow(-input.termMonths)));

  return {
    principal: toZarString(principal, 'principal'),
    monthlyInstallment: toZarString(monthlyInstallment),
    totalRepayment: toZarString(monthlyInstallment.times(input.termMonths)),
  };
}
