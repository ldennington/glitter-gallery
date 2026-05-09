"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";

interface ProductCardProps {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
}

export default function ProductCard({
  id,
  name,
  description,
  price,
  image,
  category,
}: ProductCardProps) {
  const { addItem } = useCart();

  return (
    <div className="group bg-white rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden border border-slate-100">
      <Link href={`/products/${id}`}>
        <div className="relative aspect-square bg-mane-soft flex items-center justify-center overflow-hidden">
          <Image
            src={image}
            alt={name}
            width={200}
            height={200}
            className="group-hover:scale-105 transition-transform duration-500"
          />
          <span className="absolute top-3 left-3 bg-white/90 backdrop-blur text-slate-700 text-xs font-medium px-2.5 py-1 rounded-full">
            {category}
          </span>
        </div>
      </Link>
      <div className="p-5">
        <Link href={`/products/${id}`}>
          <h3 className="font-medium text-slate-900 group-hover:text-slate-600 transition-colors">
            {name}
          </h3>
        </Link>
        <p className="text-sm text-slate-500 mt-1 line-clamp-2">{description}</p>
        <div className="flex items-center justify-between mt-5">
          <span className="text-lg font-semibold text-slate-900">
            ${price.toFixed(2)}
          </span>
          <button
            onClick={() => addItem({ id, name, price, image })}
            className="bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-4 py-2 rounded-full text-sm font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer"
          >
            Add to cart
          </button>
        </div>
      </div>
    </div>
  );
}
