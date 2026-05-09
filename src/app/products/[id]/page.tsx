import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AddToCartButton from "./AddToCartButton";

export const dynamic = "force-dynamic";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });

  if (!product) notFound();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <Link
        href="/"
        className="text-purple-600 hover:text-purple-800 text-sm font-medium mb-6 inline-block"
      >
        ← Back to shop
      </Link>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-white rounded-2xl shadow-lg p-8 border border-purple-100">
        <div className="relative h-80 bg-gradient-to-br from-purple-100 via-pink-50 to-teal-50 rounded-xl flex items-center justify-center">
          <Image
            src={product.image}
            alt={product.name}
            width={240}
            height={240}
          />
        </div>
        <div className="flex flex-col">
          <span className="self-start bg-purple-100 text-purple-700 text-xs font-medium px-2 py-1 rounded-full mb-3">
            {product.category}
          </span>
          <h1 className="text-3xl font-bold text-purple-900">{product.name}</h1>
          <p className="text-gray-600 mt-3">{product.description}</p>
          <div className="text-3xl font-bold text-purple-700 mt-6">
            ${product.price.toFixed(2)}
          </div>
          <AddToCartButton
            id={product.id}
            name={product.name}
            price={product.price}
            image={product.image}
          />
        </div>
      </div>
    </div>
  );
}
