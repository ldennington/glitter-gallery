"use client";

import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/promo";

export default function OrderTotals() {
  const { subtotal, discount, total, promo } = useCart();

  return (
    <dl className="space-y-1 text-purple-700 dark:text-purple-300">
      <div className="flex items-center justify-between">
        <dt>Subtotal</dt>
        <dd>{formatPrice(subtotal)}</dd>
      </div>
      {promo && discount > 0 && (
        <div className="flex items-center justify-between text-teal-700 dark:text-teal-300">
          <dt>Discount ({promo.code})</dt>
          <dd>−{formatPrice(discount)}</dd>
        </div>
      )}
      <div className="flex items-center justify-between pt-2">
        <dt className="font-medium">Total</dt>
        <dd className="text-xl font-bold text-purple-900 dark:text-purple-100">
          {formatPrice(total)}
        </dd>
      </div>
    </dl>
  );
}
