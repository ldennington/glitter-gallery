import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import Header from "@/components/Header";
import { CartProvider } from "@/lib/cart-context";

jest.mock("@/components/ThemeToggle", () => () => null);

it("renders the optimized logo as a home link", () => {
  render(
    <CartProvider>
      <Header />
    </CartProvider>
  );

  const logo = screen.getByRole("img", { name: "Glitter Gallery" });
  expect(logo).toHaveAttribute("src", "/logo-264.webp");
  expect(logo).toHaveAttribute("width", "88");
  expect(logo).toHaveAttribute("height", "88");
  expect(logo.closest("a")).toHaveAttribute("href", "/");
});
