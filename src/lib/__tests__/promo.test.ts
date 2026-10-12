import {
  calculateDiscountCents,
  describeDiscount,
  evaluatePromo,
  getPromoUnavailableReason,
  isWellFormedPromoCode,
  normalizePromoCode,
  type PromoDetails,
  type PromoRecord,
} from "@/lib/promo";

const percentOff: PromoDetails = {
  code: "SPARKLE10",
  description: "10% off",
  discountType: "PERCENT",
  discountValue: 10,
  minSubtotal: null,
};

const fiveOff: PromoDetails = {
  code: "GLITTER5",
  description: "$5 off $25+",
  discountType: "FIXED",
  discountValue: 5,
  minSubtotal: 25,
};

function record(overrides: Partial<PromoRecord> = {}): PromoRecord {
  return {
    ...percentOff,
    active: true,
    expiresAt: null,
    maxRedemptions: null,
    redemptionCount: 0,
    ...overrides,
  };
}

describe("normalizePromoCode / isWellFormedPromoCode", () => {
  it("trims and uppercases input", () => {
    expect(normalizePromoCode("  sparkle10 ")).toBe("SPARKLE10");
  });

  it("accepts letters, digits, dashes, and underscores", () => {
    expect(isWellFormedPromoCode("SPARKLE_10-X")).toBe(true);
  });

  it("rejects empty, spaced, symbol, or overly long codes", () => {
    expect(isWellFormedPromoCode("")).toBe(false);
    expect(isWellFormedPromoCode("SPARKLE 10")).toBe(false);
    expect(isWellFormedPromoCode("SPARKLE!")).toBe(false);
    expect(isWellFormedPromoCode("A".repeat(33))).toBe(false);
  });
});

describe("describeDiscount", () => {
  it("describes percent and fixed discounts", () => {
    expect(describeDiscount(percentOff)).toBe("10% off");
    expect(describeDiscount(fiveOff)).toBe("$5.00 off");
  });
});

describe("calculateDiscountCents", () => {
  it("rounds percent discounts to the nearest cent", () => {
    // 10% of $8.99 = 89.9¢
    expect(calculateDiscountCents(percentOff, 899)).toBe(90);
  });

  it("never discounts more than the subtotal", () => {
    expect(calculateDiscountCents(fiveOff, 300)).toBe(300);
    expect(
      calculateDiscountCents({ discountType: "PERCENT", discountValue: 150 }, 1000)
    ).toBe(1000);
  });

  it("returns zero for empty carts or non-positive values", () => {
    expect(calculateDiscountCents(percentOff, 0)).toBe(0);
    expect(
      calculateDiscountCents({ discountType: "FIXED", discountValue: -5 }, 1000)
    ).toBe(0);
  });
});

describe("evaluatePromo", () => {
  it("applies a percent discount without floating point drift", () => {
    // 3 × $10.99 = $32.97; 10% = $3.297 → $3.30
    expect(evaluatePromo(percentOff, 32.97)).toEqual({
      eligible: true,
      discount: 3.3,
      total: 29.67,
    });
  });

  it("applies a fixed discount once the minimum is met", () => {
    expect(evaluatePromo(fiveOff, 25)).toEqual({
      eligible: true,
      discount: 5,
      total: 20,
    });
  });

  it("explains how much more is needed below the minimum", () => {
    const result = evaluatePromo(fiveOff, 19.98);
    expect(result.eligible).toBe(false);
    expect(result.discount).toBe(0);
    expect(result.total).toBe(19.98);
    if (!result.eligible) {
      expect(result.reason).toBe(
        "Add $5.02 more to use GLITTER5 (minimum order $25.00)."
      );
    }
  });
});

describe("getPromoUnavailableReason", () => {
  const now = new Date("2026-06-01T00:00:00Z");

  it("returns null for a redeemable code", () => {
    expect(getPromoUnavailableReason(record(), now)).toBeNull();
    expect(
      getPromoUnavailableReason(
        record({ expiresAt: new Date("2026-07-01T00:00:00Z") }),
        now
      )
    ).toBeNull();
  });

  it("rejects inactive codes", () => {
    expect(getPromoUnavailableReason(record({ active: false }), now)).toMatch(
      /isn't valid/
    );
  });

  it("rejects expired codes", () => {
    expect(
      getPromoUnavailableReason(record({ expiresAt: now }), now)
    ).toMatch(/expired/);
  });

  it("rejects codes that hit their redemption limit", () => {
    expect(
      getPromoUnavailableReason(
        record({ maxRedemptions: 5, redemptionCount: 5 }),
        now
      )
    ).toMatch(/no longer available/);
    expect(
      getPromoUnavailableReason(
        record({ maxRedemptions: 5, redemptionCount: 4 }),
        now
      )
    ).toBeNull();
  });
});
