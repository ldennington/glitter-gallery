"use client";

import { useId, useState } from "react";
import { useCart } from "@/lib/cart-context";
import {
  INVALID_PROMO_CODE_MESSAGE,
  describeDiscount,
  evaluatePromo,
  normalizePromoCode,
  type PromoDetails,
} from "@/lib/promo";

export default function PromoCodeForm() {
  const { promo, promoEvaluation, applyPromo, removePromo, subtotal } = useCart();
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const inputId = useId();
  const errorId = `${inputId}-error`;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const normalized = normalizePromoCode(String(formData.get("promoCode") ?? ""));
    if (!normalized) {
      setError("Enter a promo code.");
      return;
    }

    setChecking(true);
    setError(null);
    try {
      const response = await fetch("/api/promo-codes/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? INVALID_PROMO_CODE_MESSAGE);
        return;
      }

      const details = data as PromoDetails;
      const evaluation = evaluatePromo(details, subtotal);
      if (!evaluation.eligible) {
        setError(evaluation.reason);
        return;
      }

      applyPromo(details);
    } catch {
      setError("We couldn't check that promo code. Please try again.");
    } finally {
      setChecking(false);
    }
  }

  if (promo) {
    return (
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-purple-800 dark:text-purple-200">
            <span className="font-semibold tracking-wide">{promo.code}</span>{" "}
            applied · {describeDiscount(promo)}
          </p>
          <button
            type="button"
            onClick={removePromo}
            className="text-pink-500 hover:text-pink-700 text-sm font-medium cursor-pointer"
            aria-label={`Remove promo code ${promo.code}`}
          >
            Remove
          </button>
        </div>
        {promo.description && (
          <p className="text-sm text-purple-500 dark:text-purple-400">
            {promo.description}
          </p>
        )}
        {promoEvaluation && !promoEvaluation.eligible && (
          <p className="text-sm text-amber-700 dark:text-amber-400" role="status">
            {promoEvaluation.reason}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label
        htmlFor={inputId}
        className="block text-sm font-medium text-purple-800 mb-1 dark:text-purple-200"
      >
        Promo code
      </label>
      <div className="flex gap-2">
        <input
          id={inputId}
          name="promoCode"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1 rounded-lg border border-purple-200 bg-white px-3 py-2 uppercase placeholder:normal-case focus:outline-none focus:ring-2 focus:ring-purple-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:ring-purple-500"
          placeholder="Enter code"
        />
        <button
          type="submit"
          disabled={checking}
          className="shrink-0 rounded-full bg-purple-100 px-4 py-2 text-sm font-medium text-purple-700 hover:bg-purple-200 transition-colors cursor-pointer disabled:opacity-60 dark:bg-slate-700 dark:text-purple-200 dark:hover:bg-slate-600"
        >
          {checking ? "Checking…" : "Apply"}
        </button>
      </div>
      {error && (
        <p
          id={errorId}
          className="mt-1 text-sm text-red-600 dark:text-red-400"
          role="alert"
        >
          {error}
        </p>
      )}
    </form>
  );
}
