import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import AddToCartButton from "@/components/AddToCartButton";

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
        className="text-purple-600 hover:text-purple-800 text-sm font-medium mb-6 inline-block dark:text-purple-300 dark:hover:text-purple-100"
      >
        ← Back to shop
      </Link>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-white rounded-2xl shadow-lg p-8 border border-purple-100 dark:bg-slate-900 dark:border-slate-700">
        <div className="relative h-80 bg-gradient-to-br from-purple-100 via-pink-50 to-teal-50 rounded-xl flex items-center justify-center">
          <Image
            src={product.image}
            alt={product.name}
            width={240}
            height={240}
          />
        </div>
        <div className="flex flex-col">
          <span className="self-start bg-purple-100 text-purple-700 text-xs font-medium px-2 py-1 rounded-full mb-3 dark:bg-purple-900/60 dark:text-purple-200">
            {product.category}
          </span>
          <h1 className="text-3xl font-bold text-purple-900 dark:text-purple-100">{product.name}</h1>
          <p className="text-gray-600 mt-3 dark:text-slate-300">{product.description}</p>
          <div className="text-3xl font-bold text-purple-700 mt-6 dark:text-purple-300">
            ${product.price.toFixed(2)}
          </div>
          <AddToCartButton
            id={product.id}
            name={product.name}
            price={product.price}
            image={product.image}
            className="mt-8 self-start bg-gradient-to-r from-purple-400 via-pink-300 to-teal-300 text-slate-700/80 px-6 py-3 rounded-full font-medium hover:brightness-105 hover:shadow-md transition-all cursor-pointer"
          >
            Add to Cart
          </AddToCartButton>
        </div>
      </div>
    </div>
  );
}
