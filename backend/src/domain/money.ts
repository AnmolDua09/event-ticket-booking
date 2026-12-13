/** Converts a decimal amount (e.g. 49.99) to integer cents (4999). */
export const toCents = (amount: number): number => Math.round(amount * 100);

/** Converts integer cents back to a decimal amount. */
export const fromCents = (cents: number): number => cents / 100;
