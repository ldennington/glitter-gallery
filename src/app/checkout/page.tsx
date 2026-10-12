"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  formatShippingAddress,
  validateStructuredAddress,
  type AddressFieldErrors,
} from "@/lib/address";
import OrderTotals from "@/components/OrderTotals";
import PromoCodeForm from "@/components/PromoCodeForm";
import { useCart } from "@/lib/cart-context";
import { US_STATES } from "@/lib/us-states";

const inputClassName =
  "w-full rounded-lg border border-purple-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-purple-500";

const labelClassName =
  "block text-sm font-medium text-purple-800 mb-1 dark:text-purple-200";

const fieldErrorClassName = "mt-1 text-sm text-red-600 dark:text-red-400";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, promo, promoEvaluation, removePromo, clearCart } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<AddressFieldErrors>({});

  // Clear a stale order error once the shopper applies or removes a promo code.
  const [errorPromo, setErrorPromo] = useState(promo);
  if (promo !== errorPromo) {
    setErrorPromo(promo);
    setError(null);
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    const structuredAddress = {
      line1: String(formData.get("addressLine1") ?? ""),
      line2: String(formData.get("addressLine2") ?? ""),
      city: String(formData.get("city") ?? ""),
      state: String(formData.get("state") ?? ""),
      zip: String(formData.get("zip") ?? ""),
    };

    const addressErrors = validateStructuredAddress(structuredAddress);
    if (Object.keys(addressErrors).length > 0) {
      setFieldErrors(addressErrors);
      setSubmitting(false);
      return;
    }

    const payload = {
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      address: formatShippingAddress(structuredAddress),
      items: items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
      })),
      // Only send a code the current cart qualifies for; the server re-checks it.
      promoCode: promo && promoEvaluation?.eligible ? promo.code : undefined,
    };

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        if (data.promoCodeRejected) {
          removePromo();
          // Keep this error visible after the promo is removed.
          setErrorPromo(null);
          setError(
            `${data.error ?? "That promo code couldn't be applied."} We removed it from your order — please review your total and try again.`
          );
          return;
        }
        setError(data.error ?? "Checkout failed. Please try again.");
        return;
      }

      clearCart();
      router.push(`/checkout/success?orderId=${encodeURIComponent(data.id)}`);
    } catch {
      setError("Network error while placing your order.");
    } finally {
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-purple-600 dark:text-purple-300">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-bold text-purple-900 mb-8 dark:text-purple-100">Checkout</h1>
      <section
        aria-label="Promo code"
        className="bg-white rounded-2xl shadow-md border border-purple-100 p-6 mb-6 dark:bg-slate-900 dark:border-slate-700"
      >
        <PromoCodeForm />
      </section>
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl shadow-md border border-purple-100 p-6 space-y-4 dark:bg-slate-900 dark:border-slate-700"
      >
        <div>
          <label htmlFor="name" className={labelClassName}>
            Name
          </label>
          <input
            id="name"
            required
            name="name"
            className={inputClassName}
          />
        </div>
        <div>
          <label htmlFor="email" className={labelClassName}>
            Email
          </label>
          <input
            id="email"
            required
            type="email"
            name="email"
            className={inputClassName}
          />
        </div>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold text-purple-900 dark:text-purple-100">
            Shipping address
          </legend>

          <div>
            <label htmlFor="addressLine1" className={labelClassName}>
              Address Line 1
            </label>
            <input
              id="addressLine1"
              name="addressLine1"
              autoComplete="address-line1"
              aria-invalid={Boolean(fieldErrors.line1)}
              aria-describedby={
                fieldErrors.line1 ? "addressLine1-error" : undefined
              }
              className={inputClassName}
            />
            {fieldErrors.line1 && (
              <p
                id="addressLine1-error"
                className={fieldErrorClassName}
                role="alert"
              >
                {fieldErrors.line1}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="addressLine2" className={labelClassName}>
              Address Line 2{" "}
              <span className="font-normal text-purple-500 dark:text-purple-400">
                (optional)
              </span>
            </label>
            <input
              id="addressLine2"
              name="addressLine2"
              autoComplete="address-line2"
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="city" className={labelClassName}>
              City
            </label>
            <input
              id="city"
              name="city"
              autoComplete="address-level2"
              aria-invalid={Boolean(fieldErrors.city)}
              aria-describedby={fieldErrors.city ? "city-error" : undefined}
              className={inputClassName}
            />
            {fieldErrors.city && (
              <p id="city-error" className={fieldErrorClassName} role="alert">
                {fieldErrors.city}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="state" className={labelClassName}>
                State
              </label>
              <select
                id="state"
                name="state"
                autoComplete="address-level1"
                defaultValue=""
                aria-invalid={Boolean(fieldErrors.state)}
                aria-describedby={
                  fieldErrors.state ? "state-error" : undefined
                }
                className={inputClassName}
              >
                <option value="" disabled>
                  Select state
                </option>
                {US_STATES.map((state) => (
                  <option key={state.code} value={state.code}>
                    {state.name}
                  </option>
                ))}
              </select>
              {fieldErrors.state && (
                <p
                  id="state-error"
                  className={fieldErrorClassName}
                  role="alert"
                >
                  {fieldErrors.state}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="zip" className={labelClassName}>
                ZIP Code
              </label>
              <input
                id="zip"
                name="zip"
                autoComplete="postal-code"
                inputMode="numeric"
                placeholder="12345 or 12345-6789"
                aria-invalid={Boolean(fieldErrors.zip)}
                aria-describedby={fieldErrors.zip ? "zip-error" : undefined}
                className={inputClassName}
              />
              {fieldErrors.zip && (
                <p id="zip-error" className={fieldErrorClassName} role="alert">
                  {fieldErrors.zip}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        <div className="border-t border-purple-100 pt-4 dark:border-slate-700">
          <OrderTotals />
        </div>

        {error && (
          <p className={fieldErrorClassName} role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer disabled:opacity-60"
        >
          {submitting ? "Placing order…" : "Place order"}
        </button>
      </form>
    </div>
  );
}
