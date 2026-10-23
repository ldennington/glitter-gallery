"use client";

import { useCart } from "@/lib/cart-context";

interface Props {
  id: string;
  name: string;
  price: number;
  image: string;
  className: string;
  children: React.ReactNode;
}

export default function AddToCartButton({
  id,
  name,
  price,
  image,
  className,
  children,
}: Props) {
  const { addItem } = useCart();

  return (
    <button
      onClick={() => addItem({ id, name, price, image })}
      className={className}
    >
      {children}
    </button>
  );
}
