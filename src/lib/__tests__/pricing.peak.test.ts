import {
  assertValidOrderTotal,
  calculateOrderTotal,
  PEAK_PROMO_CODE,
} from "@/lib/pricing";

describe("PEAK20 promo pricing regression", () => {
  it("applies a single 20% discount and yields a valid checkout total", () => {
    const lines = [{ price: 50, quantity: 2 }]; // subtotal = 100
    const total = calculateOrderTotal(lines, PEAK_PROMO_CODE);

    // PEAK20 should discount subtotal once (20%), not stack per-line + subtotal + 60% fleetwide.
    expect(total).toBe(80);
    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });

  it("computes correct totals for multi-line carts with PEAK20", () => {
    const lines = [
      { price: 10, quantity: 1 },
      { price: 30, quantity: 1 },
    ]; // subtotal = 40
    const total = calculateOrderTotal(lines, PEAK_PROMO_CODE);

    expect(total).toBe(32);
    expect(() => assertValidOrderTotal(total)).not.toThrow();
  });
});
