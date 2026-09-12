import {
  formatShippingAddress,
  isValidZipCode,
  validateStructuredAddress,
} from "@/lib/address";
import { US_STATES } from "@/lib/us-states";

describe("US_STATES", () => {
  it("includes all 50 states plus DC", () => {
    expect(US_STATES).toHaveLength(51);
    expect(US_STATES.some((s) => s.code === "DC")).toBe(true);
    expect(US_STATES.some((s) => s.code === "CA")).toBe(true);
  });
});

describe("isValidZipCode", () => {
  it("accepts 5-digit and ZIP+4 formats", () => {
    expect(isValidZipCode("94107")).toBe(true);
    expect(isValidZipCode("94107-1234")).toBe(true);
  });

  it("rejects invalid ZIP formats", () => {
    expect(isValidZipCode("9410")).toBe(false);
    expect(isValidZipCode("94107-12")).toBe(false);
    expect(isValidZipCode("abcde")).toBe(false);
    expect(isValidZipCode("")).toBe(false);
  });
});

describe("validateStructuredAddress", () => {
  const valid = {
    line1: "123 Sparkle St",
    line2: "Apt 4",
    city: "San Francisco",
    state: "CA",
    zip: "94107",
  };

  it("returns no errors for a complete address", () => {
    expect(validateStructuredAddress(valid)).toEqual({});
  });

  it("allows empty optional Address Line 2", () => {
    expect(
      validateStructuredAddress({ ...valid, line2: "" })
    ).toEqual({});
  });

  it("requires line1, city, state, and zip", () => {
    const errors = validateStructuredAddress({
      line1: "",
      line2: "",
      city: "",
      state: "",
      zip: "",
    });
    expect(errors.line1).toMatch(/required/i);
    expect(errors.city).toMatch(/required/i);
    expect(errors.state).toMatch(/required/i);
    expect(errors.zip).toMatch(/required/i);
    expect(errors.line2).toBeUndefined();
  });

  it("rejects invalid ZIP and state codes", () => {
    const errors = validateStructuredAddress({
      ...valid,
      state: "XX",
      zip: "12",
    });
    expect(errors.state).toMatch(/valid US state/i);
    expect(errors.zip).toMatch(/ZIP/i);
  });
});

describe("formatShippingAddress", () => {
  it("formats multiline address without optional line 2", () => {
    expect(
      formatShippingAddress({
        line1: "123 Sparkle St",
        city: "San Francisco",
        state: "ca",
        zip: "94107",
      })
    ).toBe("123 Sparkle St\nSan Francisco, CA 94107");
  });

  it("includes Address Line 2 when provided", () => {
    expect(
      formatShippingAddress({
        line1: "123 Sparkle St",
        line2: "Suite 200",
        city: "San Francisco",
        state: "CA",
        zip: "94107-1234",
      })
    ).toBe("123 Sparkle St\nSuite 200\nSan Francisco, CA 94107-1234");
  });
});
