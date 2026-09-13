import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing", () => {
  const sampleLines = [{ price: 10, quantity: 2 }];

  it("applies a single 20% discount instead of triple-stacking to zero", () => {
    const subtotal = 20;
    const expectedTotal = subtotal * 0.8;

    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    expect(total).toBe(expectedTotal);
    expect(total).toBeGreaterThan(0);
  });

  it("allows checkout to proceed with a valid PEAK20 order total", () => {
    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
