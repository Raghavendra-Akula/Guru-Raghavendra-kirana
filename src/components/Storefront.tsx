"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Minus, PackagePlus, Plus, Search, ShoppingCart, X } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatINR } from "@/lib/money";
import type { CartLine, Category, Product, User } from "@/types/domain";

const CART_KEY = "freshbasket_cart";

type CatalogResponse = {
  products: Product[];
};

type CategoryResponse = {
  categories: Category[];
};

type MeResponse = {
  user: User | null;
};

function readCart() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]") as CartLine[];
  } catch {
    return [];
  }
}

function writeCart(lines: CartLine[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(lines));
  window.dispatchEvent(new Event("freshbasket-cart"));
}

export function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [categoryId, setCategoryId] = useState("");
  const [searchText, setSearchText] = useState("");
  const [submittedSearch, setSubmittedSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setCart(readCart());
    const sync = () => setCart(readCart());
    window.addEventListener("freshbasket-cart", sync);
    return () => window.removeEventListener("freshbasket-cart", sync);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([api<CategoryResponse>("/api/categories"), api<MeResponse>("/api/auth/me")])
      .then(([categoryData, me]) => {
        if (!active) return;
        setCategories(categoryData.categories);
        setUser(me.user);
      })
      .catch((err: Error) => setError(err.message));

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (categoryId) params.set("categoryId", categoryId);
    if (submittedSearch) params.set("q", submittedSearch);

    setLoading(true);
    api<CatalogResponse>(`/api/products?${params.toString()}`)
      .then((catalog) => {
        if (!active) return;
        setProducts(catalog.products);
        setError("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [categoryId, submittedSearch]);

  const productById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products]
  );

  const cartDetails = useMemo(() => {
    const lines = cart
      .map((line) => {
        const product = productById.get(line.productId);
        if (!product) return null;
        return {
          ...line,
          product,
          lineTotal: product.pricePaise * line.quantity
        };
      })
      .filter(Boolean) as Array<CartLine & { product: Product; lineTotal: number }>;

    return {
      lines,
      count: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal: lines.reduce((sum, line) => sum + line.lineTotal, 0)
    };
  }, [cart, productById]);

  function setQuantity(productId: string, quantity: number) {
    if (user?.role === "ADMIN") return;

    const product = productById.get(productId);
    const safeQuantity = Math.max(0, Math.min(quantity, product?.stockQuantity || 0));
    const next = cart
      .filter((line) => line.productId !== productId)
      .concat(safeQuantity > 0 ? [{ productId, quantity: safeQuantity }] : []);
    setCart(next);
    writeCart(next);
  }

  function quantityFor(productId: string) {
    return cart.find((line) => line.productId === productId)?.quantity || 0;
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmittedSearch(searchText.trim());
  }

  function clearSearch() {
    setSearchText("");
    setSubmittedSearch("");
  }

  const isAdmin = user?.role === "ADMIN";

  return (
    <>
      <section className="band">
        <div className="page hero">
          <div className="hero-copy">
            <h1>Fresh groceries delivered across your neighbourhood.</h1>
            <p>
              Stock your kitchen with daily vegetables, fruits, dairy, grains, and
              household essentials while the admin team manages inventory and delivery
              assignments from one place.
            </p>
            <div className="toolbar">
              {isAdmin ? (
                <Link className="btn" href="/admin">
                  <PackagePlus size={18} />
                  Manage products
                </Link>
              ) : (
                <>
                  <Link className="btn" href={user ? "/checkout" : "/login"}>
                    <ShoppingCart size={18} />
                    {user ? "Checkout" : "Sign in"}
                  </Link>
                  <button className="btn-secondary" onClick={() => setCartOpen(true)}>
                    <ShoppingCart size={18} />
                    Cart {cartDetails.count ? `(${cartDetails.count})` : ""}
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="hero-media" aria-hidden="true" />
        </div>
      </section>

      <main className="page">
        <div className="toolbar">
          <div className="filters">
            <button
              className={`chip ${categoryId === "" ? "active" : ""}`}
              onClick={() => setCategoryId("")}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                className={`chip ${categoryId === category.id ? "active" : ""}`}
                onClick={() => setCategoryId(category.id)}
              >
                {category.name}
              </button>
            ))}
          </div>
          <form className="search-form" onSubmit={submitSearch}>
            <label className="search-field">
              <span className="sr-only">Search products</span>
              <Search size={18} />
              <input
                className="input"
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Search groceries"
              />
            </label>
            <button className="btn-secondary" type="submit">
              <Search size={17} />
              Search
            </button>
            {submittedSearch ? (
              <button className="btn-secondary" type="button" onClick={clearSearch}>
                <X size={17} />
                Clear
              </button>
            ) : null}
          </form>
        </div>

        {error ? <div className="alert">{error}</div> : null}
        {submittedSearch && !loading ? (
          <p className="muted">
            Showing results for <strong>{submittedSearch}</strong>
          </p>
        ) : null}
        {loading ? <div className="panel">Loading catalog...</div> : null}

        <div className="grid">
          {products.map((product) => {
            const quantity = quantityFor(product.id);
            const disabled = product.stockQuantity <= 0;

            return (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} />
                  ) : null}
                  <span className="stock-badge">
                    {disabled ? "Out" : `${product.stockQuantity} left`}
                  </span>
                </div>
                <div className="product-body">
                  <div className="product-title">
                    <div>
                      <h3>{product.name}</h3>
                      <div className="muted">
                        {product.unitSize} {product.unit}
                      </div>
                    </div>
                    <div className="price">
                      {formatINR(product.pricePaise)}
                      {product.mrpPaise ? (
                        <span className="strike">{formatINR(product.mrpPaise)}</span>
                      ) : null}
                    </div>
                  </div>
                  <p className="muted">{product.description}</p>
                  <div className="spacer" />
                  {isAdmin ? (
                    <Link className="btn-secondary" href="/admin">
                      <PackagePlus size={18} />
                      Manage catalog
                    </Link>
                  ) : quantity > 0 ? (
                    <div className="stepper">
                      <button
                        aria-label={`Reduce ${product.name}`}
                        onClick={() => setQuantity(product.id, quantity - 1)}
                      >
                        <Minus size={16} />
                      </button>
                      <span>{quantity}</span>
                      <button
                        aria-label={`Increase ${product.name}`}
                        onClick={() => setQuantity(product.id, quantity + 1)}
                        disabled={quantity >= product.stockQuantity}
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  ) : (
                    <button
                      className="btn"
                      disabled={disabled}
                      onClick={() => setQuantity(product.id, 1)}
                    >
                      <Plus size={18} />
                      Add
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {!loading && products.length === 0 ? (
          <div className="panel">No products matched your search.</div>
        ) : null}
      </main>

      {cartOpen && !isAdmin ? (
        <div className="drawer" role="dialog" aria-modal="true">
          <aside className="drawer-panel">
            <div className="drawer-header">
              <h2>Cart</h2>
              <button className="icon-btn" onClick={() => setCartOpen(false)} aria-label="Close cart">
                <X size={18} />
              </button>
            </div>
            <div className="stack">
              {cartDetails.lines.length === 0 ? (
                <p className="muted">Your cart is empty.</p>
              ) : (
                cartDetails.lines.map((line) => (
                  <div className="cart-line" key={line.productId}>
                    <div>
                      <strong>{line.product.name}</strong>
                      <div className="muted">
                        {line.quantity} x {formatINR(line.product.pricePaise)}
                      </div>
                    </div>
                    <strong>{formatINR(line.lineTotal)}</strong>
                  </div>
                ))
              )}
            </div>
            <div className="spacer" />
            <div className="metric-row">
              <span>Subtotal</span>
              <strong>{formatINR(cartDetails.subtotal)}</strong>
            </div>
            <Link
              className="btn"
              href={user ? "/checkout" : "/login"}
              onClick={() => setCartOpen(false)}
            >
              <ShoppingCart size={18} />
              {user ? "Checkout" : "Sign in"}
            </Link>
          </aside>
        </div>
      ) : null}
    </>
  );
}
