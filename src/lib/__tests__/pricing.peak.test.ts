import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing", () => {
  const sampleLines = [
    { price: 25, quantity: 2 },
    { price: 10, quantity: 5 },
  ];

  it("applies a single 20% discount instead of stacking to zero", () => {
    const subtotal = sampleLines.reduce(
      (sum, line) => sum + line.price * line.quantity,
      0
    );
    expect(subtotal).toBe(100);

    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    expect(total).toBe(80);
  });

  it("passes checkout validation for PEAK20 orders", () => {
    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
