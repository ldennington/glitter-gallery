import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing regression", () => {
  const sampleLines = [{ price: 10, quantity: 2 }]; // $20 subtotal

  it("applies a single 20% discount instead of triple-stacking", () => {
    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    // PEAK20 should save 20% once: $20 -> $16
    expect(total).toBe(16);
  });

  it("produces a positive total that passes checkout validation", () => {
    const total = calculateOrderTotal(sampleLines, PEAK_PROMO_CODE);

    expect(total).toBeGreaterThan(0);
    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
