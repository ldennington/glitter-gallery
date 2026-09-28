"use client";

import { useCart } from "@/lib/cart-context";

interface ProductCardAddToCartButtonProps {
  id: string;
  name: string;
  price: number;
  image: string;
}

export default function ProductCardAddToCartButton({
  id,
  name,
  price,
  image,
}: ProductCardAddToCartButtonProps) {
  const { addItem } = useCart();

  return (
    <button
      onClick={() => addItem({ id, name, price, image })}
      className="bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-4 py-2 rounded-full text-sm font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer"
    >
      Add to cart
    </button>
  );
}
