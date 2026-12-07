import "@testing-library/jest-dom";
import { StrictMode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import ProductCard from "@/components/ProductCard";
import AddToCartButton from "@/app/products/[id]/AddToCartButton";
import CartPage from "@/app/cart/page";
import { CartProvider, useAddToCart, useCart } from "@/lib/cart-context";
import type { PromoDetails } from "@/lib/promo";

const product = {
  id: "fairy-wing-flakes",
  name: "Fairy Wing Flakes",
  description: "Iridescent flakes",
  price: 13.99,
  image: "/products/fairy-wing.svg",
  category: "Chunky Glitter",
};
const promo: PromoDetails = {
  code: "SPARKLE10",
  description: "10% off",
  discountType: "PERCENT",
  discountValue: 10,
  minSubtotal: null,
};
const storageKey = "glitter-gallery-cart";

function Controls() {
  const cart = useCart();
  return (
    <>
      <button onClick={() => cart.applyPromo(promo)}>Apply test promo</button>
      <button onClick={cart.removePromo}>Remove test promo</button>
      <button onClick={cart.clearCart}>Clear cart</button>
      <output aria-label="Cart state">
        {JSON.stringify({ items: cart.items, promo: cart.promo, total: cart.total })}
      </output>
    </>
  );
}

function cartState() {
  return JSON.parse(screen.getByLabelText("Cart state").textContent!);
}

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe.each([
  ["homepage", <ProductCard key="home" {...product} />],
  ["product detail", <AddToCartButton key="detail" {...product} />],
])("%s cart flow", (_source, addButton) => {
  it("keeps the product when navigating to the cart and remounting after a reload", async () => {
    const user = userEvent.setup();
    const view = render(
      <CartProvider>{addButton}<Controls /></CartProvider>
    );
    await user.click(screen.getByRole("button", { name: /add to cart/i }));

    view.rerender(<CartProvider><CartPage /><Controls /></CartProvider>);
    expect(screen.getByText(product.name)).toBeInTheDocument();
    expect(screen.queryByText("Your cart is empty.")).not.toBeInTheDocument();
    expect(cartState().items).toEqual([{ ...productForCart(), quantity: 1 }]);

    view.unmount();
    render(<CartProvider><CartPage /><Controls /></CartProvider>);
    expect(screen.getByText(product.name)).toBeInTheDocument();
    expect(cartState().items).toEqual([{ ...productForCart(), quantity: 1 }]);
    expect(cartState().total).toBe(13.99);
  });
});

function productForCart() {
  const { id, name, price, image } = product;
  return { id, name, price, image };
}

it("does not rerender add-only consumers when the cart or promo changes", async () => {
  const onRender = jest.fn();
  function AddOnly() {
    const addItem = useAddToCart();
    onRender();
    return <button onClick={() => addItem(productForCart())}>Add product</button>;
  }

  const user = userEvent.setup();
  render(<CartProvider><AddOnly /><Controls /></CartProvider>);
  const initialRenders = onRender.mock.calls.length;
  await user.click(screen.getByRole("button", { name: "Add product" }));
  expect(cartState().items).toEqual([{ ...productForCart(), quantity: 1 }]);
  await user.click(screen.getByRole("button", { name: "Apply test promo" }));
  expect(cartState().promo).toEqual(promo);
  expect(onRender).toHaveBeenCalledTimes(initialRenders);
});

it("persists duplicate adds, quantity changes, and promos without losing cents", async () => {
  const user = userEvent.setup();
  const view = render(
    <CartProvider>
      <ProductCard {...product} />
      <CartPage />
      <Controls />
    </CartProvider>
  );
  await user.click(screen.getByRole("button", { name: /add to cart/i }));
  await user.click(screen.getByRole("button", { name: /add to cart/i }));
  await user.click(screen.getByRole("button", { name: "Increase quantity" }));
  await user.click(screen.getByRole("button", { name: "Apply test promo" }));
  view.unmount();

  const restored = render(<CartProvider><CartPage /><Controls /></CartProvider>);
  expect(cartState().items[0].quantity).toBe(3);
  expect(cartState().promo).toEqual(promo);
  expect(cartState().total).toBe(37.77);

  await user.click(screen.getByRole("button", { name: "Decrease quantity" }));
  await user.click(screen.getByRole("button", { name: "Remove test promo" }));
  restored.unmount();
  render(<CartProvider><Controls /></CartProvider>);
  expect(cartState().items[0].quantity).toBe(2);
  expect(cartState().promo).toBeNull();
  expect(cartState().total).toBe(27.98);
});

it.each(["Remove", "Decrease quantity", "Clear cart"])(
  "does not resurrect items after %s and a reload",
  async (button) => {
    sessionStorage.setItem(storageKey, JSON.stringify({
      items: [{ ...productForCart(), quantity: 1 }],
      promo: null,
    }));
    const user = userEvent.setup();
    const view = render(<CartProvider><CartPage /><Controls /></CartProvider>);
    await user.click(screen.getByRole("button", { name: button }));
    expect(sessionStorage.getItem(storageKey)).toBeNull();
    view.unmount();
    render(<CartProvider><CartPage /></CartProvider>);
    expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
  }
);

it("clears the saved promo along with the cart on checkout completion", async () => {
  sessionStorage.setItem(storageKey, JSON.stringify({
    items: [{ ...productForCart(), quantity: 1 }],
    promo,
  }));
  const user = userEvent.setup();
  const view = render(<CartProvider><Controls /></CartProvider>);
  await user.click(screen.getByRole("button", { name: "Clear cart" }));
  view.unmount();
  render(<CartProvider><Controls /></CartProvider>);
  expect(cartState()).toEqual({ items: [], promo: null, total: 0 });
  expect(sessionStorage.getItem(storageKey)).toBeNull();
});

it("does not overwrite saved data during hydration, including Strict Mode effects", () => {
  const saved = JSON.stringify({
    items: [{ ...productForCart(), quantity: 2 }],
    promo,
  });
  sessionStorage.setItem(storageKey, saved);
  const setItem = jest.spyOn(Storage.prototype, "setItem");
  const removeItem = jest.spyOn(Storage.prototype, "removeItem");

  const html = renderToString(<CartProvider><CartPage /></CartProvider>);
  expect(html).toContain("Your cart is empty.");
  expect(setItem).not.toHaveBeenCalled();
  expect(removeItem).not.toHaveBeenCalled();

  const container = document.createElement("div");
  container.innerHTML = html;
  document.body.appendChild(container);
  const recoverableError = jest.fn();
  const view = render(
    <StrictMode><CartProvider><CartPage /></CartProvider></StrictMode>,
    { container, hydrate: true, onRecoverableError: recoverableError }
  );
  expect(recoverableError).not.toHaveBeenCalled();
  expect(screen.getByText(product.name)).toBeInTheDocument();
  expect(sessionStorage.getItem(storageKey)).toBe(saved);
  expect(removeItem).not.toHaveBeenCalled();
  view.unmount();
  container.remove();
});

it.each([
  "{broken",
  JSON.stringify({ items: [{ id: "invalid" }], promo: null }),
  JSON.stringify({ items: [{ ...productForCart(), quantity: -1 }], promo: null }),
  JSON.stringify({ items: [], promo: { code: "INVALID" } }),
])("reports malformed stored data and starts with an empty cart", (saved) => {
  sessionStorage.setItem(storageKey, saved);
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  render(<CartProvider><CartPage /></CartProvider>);
  expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
  expect(error).toHaveBeenCalledWith(
    "Unable to restore the saved cart.", expect.any(Error)
  );
  expect(sessionStorage.getItem(storageKey)).toBeNull();
});

it("keeps the in-memory cart working and reports unavailable storage", async () => {
  jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new DOMException("Storage blocked", "SecurityError");
  });
  jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("Storage full", "QuotaExceededError");
  });
  const error = jest.spyOn(console, "error").mockImplementation(() => {});
  const user = userEvent.setup();
  render(<CartProvider><ProductCard {...product} /><Controls /></CartProvider>);
  await user.click(screen.getByRole("button", { name: /add to cart/i }));
  expect(cartState().items[0].quantity).toBe(1);
  expect(error).toHaveBeenCalledWith(
    "Unable to restore the saved cart.", expect.any(DOMException)
  );
  expect(error).toHaveBeenCalledWith(
    "Unable to save the cart for navigation.", expect.any(DOMException)
  );
});

it("starts a new tab session empty", () => {
  sessionStorage.clear();
  render(<CartProvider><CartPage /></CartProvider>);
  expect(screen.getByText("Your cart is empty.")).toBeInTheDocument();
});
