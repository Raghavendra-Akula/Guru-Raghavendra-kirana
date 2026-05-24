"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, PackageCheck, Truck } from "lucide-react";
import { api } from "@/lib/client-api";
import { formatINR } from "@/lib/money";
import { orderStatusFlow, orderStatusLabels, statusIndex } from "@/lib/status";
import type { Order } from "@/types/domain";

type OrderResponse = {
  order: Order;
};

export function OrderTracker({ orderId }: { orderId: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api<OrderResponse>(`/api/orders/${orderId}`)
      .then((response) => setOrder(response.order))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  if (loading) {
    return <main className="page"><div className="panel">Loading order...</div></main>;
  }

  if (error || !order) {
    return (
      <main className="auth-wrap">
        <section className="auth-card stack">
          <h1>Order</h1>
          <div className="alert">{error || "Order not found."}</div>
          <Link className="btn" href="/account">
            Account
          </Link>
        </section>
      </main>
    );
  }

  const currentIndex = statusIndex(order.status);

  return (
    <main className="page two-col">
      <section className="panel stack">
        <div className="row">
          <div>
            <h1>{order.orderNumber}</h1>
            <p className="muted">{new Date(order.createdAt).toLocaleString("en-IN")}</p>
          </div>
          <span
            className={`status-badge ${
              order.status === "CANCELLED" ? "danger" : order.paymentStatus === "PENDING" ? "warning" : ""
            }`}
          >
            {orderStatusLabels[order.status]}
          </span>
        </div>

        <div className="timeline">
          {orderStatusFlow.map((status, index) => (
            <div
              className={`timeline-step ${index <= currentIndex ? "done" : ""}`}
              key={status}
            >
              <span className="timeline-dot">
                {index <= currentIndex ? <Check size={16} /> : index + 1}
              </span>
              <strong>{orderStatusLabels[status]}</strong>
            </div>
          ))}
        </div>

        {order.assignedPartner ? (
          <div className="success icon-text">
            <Truck size={18} />
            {order.assignedPartner.name} is assigned
          </div>
        ) : null}

        {order.statusEvents?.length ? (
          <div className="stack">
            <h2>Updates</h2>
            {order.statusEvents.map((event) => (
              <div className="order-card" key={event.id}>
                <strong>{orderStatusLabels[event.status]}</strong>
                <p className="muted">
                  {new Date(event.createdAt).toLocaleString("en-IN")}
                  {event.note ? ` - ${event.note}` : ""}
                </p>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <aside className="panel stack">
        <h2>Summary</h2>
        {order.items.map((item) => (
          <div className="cart-line" key={item.id}>
            <div>
              <strong>{item.productName}</strong>
              <p className="muted">
                {item.quantity} x {formatINR(item.pricePaise)}
              </p>
            </div>
            <strong>{formatINR(item.lineTotalPaise)}</strong>
          </div>
        ))}
        <div className="metric-row">
          <span>Delivery</span>
          <strong>{formatINR(order.deliveryFeePaise)}</strong>
        </div>
        <div className="metric-row">
          <span>Total</span>
          <strong>{formatINR(order.totalPaise)}</strong>
        </div>
        <div className="status-badge">
          {order.paymentMethod === "COD" ? "Cash on delivery" : "Razorpay"} ·{" "}
          {order.paymentStatus.toLowerCase()}
        </div>
        <Link className="btn-secondary" href="/account">
          <PackageCheck size={18} />
          Orders
        </Link>
      </aside>
    </main>
  );
}
