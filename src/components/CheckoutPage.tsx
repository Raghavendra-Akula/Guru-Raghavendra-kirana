"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CreditCard, IndianRupee, MapPin, Plus, ShoppingBag, Truck } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatINR } from "@/lib/money";
import type { Address, CartLine, Order, PaymentMethod, Product, User } from "@/types/domain";

const CART_KEY = "freshbasket_cart";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

type ProductsResponse = {
  products: Product[];
};

type MeResponse = {
  user: User | null;
};

type AddressesResponse = {
  addresses: Address[];
};

type AddressResponse = {
  address: Address;
};

type CheckoutResponse = {
  order: Order;
  razorpay: {
    keyId: string;
    orderId: string;
    amount: number;
    currency: string;
    name: string;
    description: string;
    prefill: {
      name: string;
      email: string;
      contact: string;
    };
  } | null;
};

type VerifyResponse = {
  order: Order;
};

const emptyAddress = {
  label: "Home",
  fullName: "",
  phone: "",
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
  isDefault: true
};

function readCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]") as CartLine[];
  } catch {
    return [];
  }
}

function clearCart() {
  localStorage.setItem(CART_KEY, "[]");
  window.dispatchEvent(new Event("freshbasket-cart"));
}

function loadRazorpay() {
  return new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("COD");
  const [notes, setNotes] = useState("");
  const [addressForm, setAddressForm] = useState(emptyAddress);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  useEffect(() => {
    const cartLines = readCart();
    setCart(cartLines);
    Promise.all([
      api<MeResponse>("/api/auth/me"),
      api<ProductsResponse>("/api/products"),
      api<AddressesResponse>("/api/addresses").catch(() => ({ addresses: [] }))
    ])
      .then(([me, productData, addressData]) => {
        setUser(me.user);
        setProducts(productData.products);
        setAddresses(addressData.addresses);
        setSelectedAddressId(
          addressData.addresses.find((address) => address.isDefault)?.id ||
            addressData.addresses[0]?.id ||
            ""
        );
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const cartDetails = useMemo(() => {
    const productById = new Map(products.map((product) => [product.id, product]));
    const lines = cart
      .map((line) => {
        const product = productById.get(line.productId);
        if (!product) return null;
        return { ...line, product, lineTotal: product.pricePaise * line.quantity };
      })
      .filter(Boolean) as Array<CartLine & { product: Product; lineTotal: number }>;
    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const deliveryFee = subtotal >= 49900 || subtotal === 0 ? 0 : 4000;
    const total = subtotal + deliveryFee;
    return { lines, subtotal, deliveryFee, total };
  }, [cart, products]);

  const itemCount = cartDetails.lines.reduce((sum, line) => sum + line.quantity, 0);
  const itemLabel = `${itemCount} ${itemCount === 1 ? "item" : "items"}`;
  const freeDeliveryRemaining = Math.max(0, 49900 - cartDetails.subtotal);
  const placeOrderLabel = placing
    ? "Placing order..."
    : cartDetails.lines.length === 0
      ? "Cart is empty"
      : !selectedAddressId
        ? "Add address to order"
        : paymentMethod === "COD"
          ? "Place COD order"
          : "Pay and place order";

  async function addAddress(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    try {
      const response = await api<AddressResponse>("/api/addresses", {
        method: "POST",
        body: JSON.stringify({
          ...addressForm,
          latitude: addressForm.latitude ? Number(addressForm.latitude) : null,
          longitude: addressForm.longitude ? Number(addressForm.longitude) : null
        })
      });
      setAddresses((current) => [response.address, ...current]);
      setSelectedAddressId(response.address.id);
      setAddressForm(emptyAddress);
      setMessage("Address saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save address.");
    }
  }

  async function placeOrder() {
    if (user?.role !== "CUSTOMER") {
      setError("Admin accounts manage the store and cannot place customer orders.");
      return;
    }

    if (!selectedAddressId) {
      setError("Select or add a delivery address.");
      return;
    }

    setPlacing(true);
    setError("");
    setMessage("");

    try {
      const response = await api<CheckoutResponse>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          addressId: selectedAddressId,
          paymentMethod,
          notes,
          items: cart.map((line) => ({
            productId: line.productId,
            quantity: line.quantity
          }))
        })
      });

      if (paymentMethod === "COD") {
        clearCart();
        router.push(`/orders/${response.order.id}`);
        return;
      }

      if (!response.razorpay) throw new Error("Razorpay checkout was not created.");
      const loaded = await loadRazorpay();
      if (!loaded || !window.Razorpay) {
        throw new Error("Razorpay checkout could not be loaded.");
      }

      const checkout = new window.Razorpay({
        key: response.razorpay.keyId,
        amount: response.razorpay.amount,
        currency: response.razorpay.currency,
        name: response.razorpay.name,
        description: response.razorpay.description,
        order_id: response.razorpay.orderId,
        prefill: response.razorpay.prefill,
        theme: { color: "#1f7a4d" },
        handler: async (paymentResponse: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verified = await api<VerifyResponse>("/api/payments/razorpay/verify", {
            method: "POST",
            body: JSON.stringify(paymentResponse)
          });
          clearCart();
          router.push(`/orders/${verified.order.id}`);
        },
        modal: {
          ondismiss: () => setPlacing(false)
        }
      });

      checkout.open();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place order.");
      setPlacing(false);
    }
  }

  if (loading) {
    return (
      <main className="checkout-page">
        <div className="checkout-shell">
          <div className="checkout-loading">Loading checkout...</div>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-wrap">
        <section className="auth-card stack">
          <h1>Sign in</h1>
          <p className="muted">Checkout requires a customer account.</p>
          <Link className="btn" href="/login">
            Sign in
          </Link>
        </section>
      </main>
    );
  }

  if (user.role !== "CUSTOMER") {
    return (
      <main className="auth-wrap">
        <section className="auth-card stack">
          <h1>Checkout</h1>
          <p className="muted">
            Admin accounts manage catalog, inventory, orders, and delivery assignments.
            Use a customer account to place orders.
          </p>
          <Link className="btn" href="/admin">
            Admin console
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <div className="checkout-shell">
        <section className="checkout-heading">
          <div>
            <span className="eyebrow">Secure checkout</span>
            <h1>Place your order</h1>
            <p className="muted">
              Review delivery details, payment, and your basket before ordering.
            </p>
          </div>
          <div className="checkout-progress" aria-label="Checkout sections">
            <span className="checkout-step is-active">
              <MapPin size={16} />
              Address
            </span>
            <span className="checkout-step is-active">
              <CreditCard size={16} />
              Payment
            </span>
            <span className="checkout-step">
              <ShoppingBag size={16} />
              Summary
            </span>
          </div>
        </section>

        <div className="checkout-layout">
          <section className="checkout-flow">
            <section className="checkout-card">
              <div className="checkout-card-header">
                <span className="checkout-icon">
                  <MapPin size={20} />
                </span>
                <div>
                  <h2>Delivery address</h2>
                  <p className="muted">
                    {addresses.length
                      ? `${addresses.length} saved address${addresses.length > 1 ? "es" : ""}`
                      : "Add an address to continue"}
                  </p>
                </div>
              </div>

              {addresses.length ? (
                <div className="address-list">
                  {addresses.map((address) => {
                    const selected = selectedAddressId === address.id;

                    return (
                      <label
                        className={`address-choice ${selected ? "is-selected" : ""}`}
                        key={address.id}
                      >
                        <input
                          className="choice-input"
                          type="radio"
                          name="address"
                          checked={selected}
                          onChange={() => setSelectedAddressId(address.id)}
                        />
                        <span className="address-choice-body">
                          <span className="address-choice-title">
                            <strong>{address.label}</strong>
                            {address.isDefault ? (
                              <span className="mini-badge">Default</span>
                            ) : null}
                          </span>
                          <span>
                            {address.fullName} - {address.phone}
                          </span>
                          <span className="muted">
                            {address.line1}
                            {address.line2 ? `, ${address.line2}` : ""}, {address.city},{" "}
                            {address.state} {address.pincode}
                          </span>
                          {address.landmark ? (
                            <span className="muted">Landmark: {address.landmark}</span>
                          ) : null}
                        </span>
                        <span className="radio-mark" aria-hidden="true" />
                      </label>
                    );
                  })}
                </div>
              ) : (
                <div className="checkout-empty-state">No saved delivery addresses.</div>
              )}

              <div className="address-form-panel">
                <div className="subsection-title">
                  <Plus size={17} />
                  Add a new address
                </div>
                <form className="address-form" onSubmit={addAddress}>
                  <label className="field">
                    <span>Label</span>
                    <input
                      className="input"
                      placeholder="Home"
                      value={addressForm.label}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, label: event.target.value })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Full name</span>
                    <input
                      className="input"
                      placeholder="Name"
                      value={addressForm.fullName}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, fullName: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Phone</span>
                    <input
                      className="input"
                      placeholder="10-digit mobile"
                      inputMode="tel"
                      value={addressForm.phone}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, phone: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Pincode</span>
                    <input
                      className="input"
                      placeholder="560001"
                      inputMode="numeric"
                      value={addressForm.pincode}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, pincode: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field full">
                    <span>Address line 1</span>
                    <input
                      className="input"
                      placeholder="House number and street"
                      value={addressForm.line1}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, line1: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Address line 2</span>
                    <input
                      className="input"
                      placeholder="Apartment, floor, area"
                      value={addressForm.line2}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, line2: event.target.value })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Landmark</span>
                    <input
                      className="input"
                      placeholder="Nearby place"
                      value={addressForm.landmark}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, landmark: event.target.value })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>City</span>
                    <input
                      className="input"
                      placeholder="City"
                      value={addressForm.city}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, city: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>State</span>
                    <input
                      className="input"
                      placeholder="State"
                      value={addressForm.state}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, state: event.target.value })
                      }
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Latitude</span>
                    <input
                      className="input"
                      placeholder="Optional"
                      inputMode="decimal"
                      value={addressForm.latitude}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, latitude: event.target.value })
                      }
                    />
                  </label>
                  <label className="field">
                    <span>Longitude</span>
                    <input
                      className="input"
                      placeholder="Optional"
                      inputMode="decimal"
                      value={addressForm.longitude}
                      onChange={(event) =>
                        setAddressForm({ ...addressForm, longitude: event.target.value })
                      }
                    />
                  </label>
                  <button className="btn-secondary address-save" type="submit">
                    <Plus size={17} />
                    Save address
                  </button>
                </form>
              </div>
            </section>

            <section className="checkout-card">
              <div className="checkout-card-header">
                <span className="checkout-icon">
                  <CreditCard size={20} />
                </span>
                <div>
                  <h2>Payment</h2>
                  <p className="muted">Cash on delivery or Razorpay online payment.</p>
                </div>
              </div>

              <div className="payment-grid">
                <label
                  className={`payment-choice ${paymentMethod === "COD" ? "is-selected" : ""}`}
                >
                  <input
                    className="choice-input"
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "COD"}
                    onChange={() => setPaymentMethod("COD")}
                  />
                  <span className="payment-choice-icon">
                    <Truck size={19} />
                  </span>
                  <span className="payment-copy">
                    <strong>Cash on delivery</strong>
                    <span className="muted">Pay when the order arrives.</span>
                  </span>
                  <span className="radio-mark" aria-hidden="true" />
                </label>
                <label
                  className={`payment-choice ${
                    paymentMethod === "RAZORPAY" ? "is-selected" : ""
                  }`}
                >
                  <input
                    className="choice-input"
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === "RAZORPAY"}
                    onChange={() => setPaymentMethod("RAZORPAY")}
                  />
                  <span className="payment-choice-icon">
                    <IndianRupee size={19} />
                  </span>
                  <span className="payment-copy">
                    <strong>Razorpay online</strong>
                    <span className="muted">Cards, UPI, wallets, and net banking.</span>
                  </span>
                  <span className="radio-mark" aria-hidden="true" />
                </label>
              </div>

              <label className="field notes-field">
                <span>Order notes</span>
                <textarea
                  className="textarea"
                  placeholder="Delivery instructions or preferred timing"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </label>
            </section>
          </section>

          <aside className="checkout-summary">
            <div className="summary-header">
              <div>
                <span className="eyebrow">Basket</span>
                <h2>Order summary</h2>
              </div>
              <span className="summary-count">{itemLabel}</span>
            </div>

            {error ? <div className="alert">{error}</div> : null}
            {message ? <div className="success">{message}</div> : null}

            <div className="summary-items">
              {cartDetails.lines.length === 0 ? (
                <div className="checkout-empty-state">Your cart is empty.</div>
              ) : (
                cartDetails.lines.map((line) => (
                  <div className="summary-line" key={line.productId}>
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

            {cartDetails.subtotal > 0 ? (
              <div className="delivery-note">
                {cartDetails.deliveryFee === 0
                  ? "Free delivery applied."
                  : `${formatINR(freeDeliveryRemaining)} more for free delivery.`}
              </div>
            ) : null}

            <div className="summary-totals">
              <div className="metric-row">
                <span>Subtotal</span>
                <strong>{formatINR(cartDetails.subtotal)}</strong>
              </div>
              <div className="metric-row">
                <span>Delivery</span>
                <strong>{formatINR(cartDetails.deliveryFee)}</strong>
              </div>
              <div className="metric-row total-row">
                <span>Total</span>
                <strong>{formatINR(cartDetails.total)}</strong>
              </div>
            </div>

            <button
              className="btn checkout-place-order"
              type="button"
              onClick={placeOrder}
              disabled={placing || cartDetails.lines.length === 0 || !selectedAddressId}
            >
              <CreditCard size={18} />
              {placeOrderLabel}
            </button>
            <Link className="continue-shopping" href="/">
              Continue shopping
            </Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
