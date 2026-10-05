import {
  calculateConsolidationInstallment,
  type ConsolidationInstallmentInput,
} from './consolidation-calculator';

describe('calculateConsolidationInstallment', () => {
  it('uses decimal arithmetic and half-even rounding', () => {
    const input: ConsolidationInstallmentInput = {
      principal: '2.685',
      annualRate: '0',
      termMonths: 1,
    };

    expect(calculateConsolidationInstallment(input)).toEqual({
      principal: '2.68',
      monthlyInstallment: '2.68',
      totalRepayment: '2.68',
    });
  });

  it('rejects invalid decimal inputs', () => {
    expect(() =>
      calculateConsolidationInstallment({
        principal: '-1',
        annualRate: '15',
        termMonths: 12,
      }),
    ).toThrow('principal must be a non-negative finite decimal amount');
  });
});
