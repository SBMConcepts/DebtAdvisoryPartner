import Decimal from 'decimal.js';

export const ZAR_DECIMAL_PLACES = 2;

function invalidAmount(fieldName: string): RangeError {
  return new RangeError(
    `${fieldName} must be a non-negative finite decimal amount`,
  );
}

export function parseZar(value: Decimal.Value, fieldName = 'amount'): Decimal {
  let amount: Decimal;

  try {
    amount = new Decimal(value);
  } catch {
    throw invalidAmount(fieldName);
  }

  if (!amount.isFinite() || amount.isNegative()) {
    throw invalidAmount(fieldName);
  }

  return amount;
}

export function roundZar(value: Decimal.Value, fieldName = 'amount'): Decimal {
  return parseZar(value, fieldName).toDecimalPlaces(
    ZAR_DECIMAL_PLACES,
    Decimal.ROUND_HALF_EVEN,
  );
}

export function toZarString(
  value: Decimal.Value,
  fieldName = 'amount',
): string {
  return roundZar(value, fieldName).toFixed(ZAR_DECIMAL_PLACES);
}
