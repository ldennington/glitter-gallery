import Link from "next/link";

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  const { orderId } = await searchParams;

  return (
    <div className="max-w-xl mx-auto px-4 py-20 text-center">
      <h1 className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">
        ✨ Order placed! ✨
      </h1>
      <p className="text-purple-700 mt-4 dark:text-purple-200">
        Thanks for shopping with Glitter Gallery. Your sparkle is on its way.
      </p>
      {orderId && (
        <p className="text-sm text-purple-600 mt-2 dark:text-purple-300">
          Order ID: <span className="font-mono">{orderId}</span>
        </p>
      )}
      <Link
        href="/"
        className="inline-block mt-8 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-3 rounded-full font-medium hover:from-purple-600 hover:to-pink-600 transition-all"
      >
        Keep shopping
      </Link>
    </div>
  );
}
