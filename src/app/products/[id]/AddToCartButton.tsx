"use client";

import { useLDClient } from "launchdarkly-react-client-sdk";
import { useCart } from "@/lib/cart-context";

interface Props {
  id: string;
  name: string;
  price: number;
  image: string;
}

export default function AddToCartButton({ id, name, price, image }: Props) {
  const { addItem } = useCart();
  const ldClient = useLDClient();
  return (
    <button
      onClick={() => {
        addItem({ id, name, price, image });
        ldClient?.track("add-to-cart", { productId: id, name }, price);
      }}
      className="mt-8 self-start bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer"
    >
      Add to Cart
    </button>
  );
}
