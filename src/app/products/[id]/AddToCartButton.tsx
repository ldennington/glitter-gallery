"use client";

import { useCart } from "@/lib/cart-context";

interface Props {
  id: string;
  name: string;
  price: number;
  image: string;
  className?: string;
  label?: string;
}

export default function AddToCartButton(
  {
    id,
    name,
    price,
    image,
    className = "mt-8 self-start bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer",
    label = "Add to Cart",
  }: Props
) {
  const { addItem } = useCart();
  return (
    <button
      onClick={() => {
        addItem({ id, name, price, image });
      }}
      className={className}
    >
      {label}
    </button>
  );
}
