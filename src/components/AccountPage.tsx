"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, MapPin, PackageCheck, ShoppingBag } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatINR } from "@/lib/money";
import { orderStatusLabels } from "@/lib/status";
import type { Address, Order, User } from "@/types/domain";

type MeResponse = { user: User | null };
type OrdersResponse = { orders: Order[] };
type AddressesResponse = { addresses: Address[] };

export function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api<MeResponse>("/api/auth/me"),
      api<OrdersResponse>("/api/orders").catch(() => ({ orders: [] })),
      api<AddressesResponse>("/api/addresses").catch(() => ({ addresses: [] }))
    ])
      .then(([me, orderData, addressData]) => {
        setUser(me.user);
        setOrders(orderData.orders);
        setAddresses(addressData.addresses);
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function logout() {
    await api("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (loading) {
    return <main className="page"><div className="panel">Loading account...</div></main>;
  }

  if (!user) {
    return (
      <main className="auth-wrap">
        <section className="auth-card stack">
          <h1>Account</h1>
          <p className="muted">Sign in to view orders and addresses.</p>
          <Link className="btn" href="/login">
            Sign in
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="page stack">
      <section className="panel row">
        <div>
          <h1>{user.name || user.email || user.phone}</h1>
          <p className="muted">{user.email || user.phone}</p>
        </div>
        <button className="btn-secondary" onClick={logout}>
          <LogOut size={18} />
          Logout
        </button>
      </section>

      {error ? <div className="alert">{error}</div> : null}

      <section className="two-col">
        <div className="panel stack">
          <div className="row">
            <h2>Orders</h2>
            <ShoppingBag size={20} />
          </div>
          {orders.length === 0 ? <p className="muted">No orders yet.</p> : null}
          {orders.map((order) => (
            <article className="order-card stack" key={order.id}>
              <div className="row">
                <div>
                  <h3>{order.orderNumber}</h3>
                  <p className="muted">
                    {new Date(order.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <span className="status-badge">{orderStatusLabels[order.status]}</span>
              </div>
              <div className="row">
                <span className="muted">{order.items.length} items</span>
                <strong>{formatINR(order.totalPaise)}</strong>
              </div>
              <Link className="btn-secondary" href={`/orders/${order.id}`}>
                <PackageCheck size={18} />
                Track
              </Link>
            </article>
          ))}
        </div>

        <aside className="panel stack">
          <div className="row">
            <h2>Addresses</h2>
            <MapPin size={20} />
          </div>
          {addresses.length === 0 ? <p className="muted">No saved addresses.</p> : null}
          {addresses.map((address) => (
            <div className="order-card" key={address.id}>
              <strong>{address.label}</strong>
              <p className="muted">
                {address.line1}, {address.city}, {address.state} {address.pincode}
              </p>
            </div>
          ))}
          <Link className="btn" href="/checkout">
            Add during checkout
          </Link>
        </aside>
      </section>
    </main>
  );
}
