"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Boxes,
  Check,
  ClipboardList,
  PackagePlus,
  RefreshCw,
  ShieldAlert,
  Truck,
  Users
} from "lucide-react";
import { api } from "@/lib/client-api";
import { formatINR } from "@/lib/money";
import { orderStatusLabels } from "@/lib/status";
import type {
  Category,
  DeliveryPartner,
  Order,
  OrderStatus,
  PartnerSuggestion,
  Product,
  User
} from "@/types/domain";

type OverviewResponse = {
  metrics: {
    productCount: number;
    lowStockCount: number;
    openOrders: number;
    paidOrders: number;
    partnersAvailable: number;
  };
  recentOrders: Order[];
};

type ProductsResponse = { products: Product[] };
type CategoriesResponse = { categories: Category[] };
type OrdersResponse = { orders: Order[] };
type PartnersResponse = { partners: DeliveryPartner[] };
type UsersResponse = { users: Array<User & { _count: { orders: number } }> };
type ProductResponse = { product: Product };
type PartnerResponse = { partner: DeliveryPartner };
type OrderResponse = { order: Order };
type SuggestionsResponse = { suggestions: PartnerSuggestion[] };

const statuses: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PACKING",
  "READY_FOR_PICKUP",
  "ASSIGNED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED"
];

const initialProductForm = {
  categoryId: "",
  name: "",
  description: "",
  sku: "",
  imageUrl: "",
  unit: "kg",
  unitSize: "1",
  priceRupees: "",
  mrpRupees: "",
  stockQuantity: "20",
  lowStockAt: "5",
  taxPercent: "0",
  isActive: true,
  isFeatured: false
};

const initialPartnerForm = {
  name: "",
  phone: "",
  type: "OWN_STAFF",
  currentZone: "",
  vehicleNumber: "",
  maxActiveOrders: "5",
  baseLatitude: "",
  baseLongitude: "",
  isAvailable: true
};

export function AdminDashboard() {
  const [tab, setTab] = useState<"overview" | "products" | "orders" | "partners" | "users">(
    "overview"
  );
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [partners, setPartners] = useState<DeliveryPartner[]>([]);
  const [users, setUsers] = useState<Array<User & { _count: { orders: number } }>>([]);
  const [productForm, setProductForm] = useState(initialProductForm);
  const [categoryName, setCategoryName] = useState("");
  const [partnerForm, setPartnerForm] = useState(initialPartnerForm);
  const [assigningOrderId, setAssigningOrderId] = useState("");
  const [suggestions, setSuggestions] = useState<PartnerSuggestion[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const activeOrder = useMemo(
    () => orders.find((order) => order.id === assigningOrderId) || null,
    [assigningOrderId, orders]
  );

  async function refreshAll() {
    setLoading(true);
    setError("");
    try {
      const [
        overviewData,
        productData,
        categoryData,
        orderData,
        partnerData,
        userData
      ] = await Promise.all([
        api<OverviewResponse>("/api/admin/overview"),
        api<ProductsResponse>("/api/products?includeInactive=true"),
        api<CategoriesResponse>("/api/categories?includeInactive=true"),
        api<OrdersResponse>("/api/admin/orders"),
        api<PartnersResponse>("/api/admin/delivery-partners"),
        api<UsersResponse>("/api/admin/users")
      ]);

      setOverview(overviewData);
      setProducts(productData.products);
      setCategories(categoryData.categories);
      setOrders(orderData.orders);
      setPartners(partnerData.partners);
      setUsers(userData.users);
      setProductForm((current) => ({
        ...current,
        categoryId: current.categoryId || categoryData.categories[0]?.id || ""
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Admin data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshAll();
  }, []);

  async function createCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setError("");
    setMessage("");
    try {
      await api("/api/categories", {
        method: "POST",
        body: JSON.stringify({ name: categoryName, isActive: true, sortOrder: 0 })
      });
      setCategoryName("");
      setMessage("Category created.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create category.");
    }
  }

  async function createProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/api/products", {
        method: "POST",
        body: JSON.stringify({
          categoryId: productForm.categoryId,
          name: productForm.name,
          description: productForm.description,
          sku: productForm.sku,
          imageUrl: productForm.imageUrl,
          unit: productForm.unit,
          unitSize: productForm.unitSize,
          pricePaise: Math.round(Number(productForm.priceRupees) * 100),
          mrpPaise: productForm.mrpRupees
            ? Math.round(Number(productForm.mrpRupees) * 100)
            : null,
          stockQuantity: Number(productForm.stockQuantity),
          lowStockAt: Number(productForm.lowStockAt),
          taxPercent: Number(productForm.taxPercent),
          isActive: productForm.isActive,
          isFeatured: productForm.isFeatured
        })
      });
      setProductForm({ ...initialProductForm, categoryId: categories[0]?.id || "" });
      setMessage("Product saved.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save product.");
    }
  }

  async function updateProduct(product: Product, overrides: Partial<Product>) {
    const next = { ...product, ...overrides };
    const response = await api<ProductResponse>(`/api/products/${product.id}`, {
      method: "PUT",
      body: JSON.stringify({
        categoryId: next.categoryId,
        name: next.name,
        description: next.description || "",
        sku: next.sku || "",
        imageUrl: next.imageUrl || "",
        unit: next.unit,
        unitSize: next.unitSize,
        pricePaise: next.pricePaise,
        mrpPaise: next.mrpPaise,
        stockQuantity: next.stockQuantity,
        lowStockAt: next.lowStockAt,
        taxPercent: Number(next.taxPercent),
        isActive: next.isActive,
        isFeatured: next.isFeatured
      })
    });
    setProducts((current) =>
      current.map((item) => (item.id === response.product.id ? response.product : item))
    );
  }

  async function updateOrderStatus(order: Order, status: OrderStatus) {
    setError("");
    setMessage("");
    try {
      const response = await api<OrderResponse>(`/api/admin/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, note: `Admin moved order to ${status}.` })
      });
      setOrders((current) =>
        current.map((item) => (item.id === response.order.id ? response.order : item))
      );
      setMessage("Order updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update order.");
    }
  }

  async function loadSuggestions(orderId: string) {
    setAssigningOrderId(orderId);
    setSuggestions([]);
    setError("");
    try {
      const response = await api<SuggestionsResponse>(
        `/api/admin/orders/${orderId}/assignment`
      );
      setSuggestions(response.suggestions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load suggestions.");
    }
  }

  async function assignPartner(partnerId: string) {
    if (!assigningOrderId) return;
    setError("");
    setMessage("");
    try {
      const response = await api<OrderResponse>(
        `/api/admin/orders/${assigningOrderId}/assignment`,
        {
          method: "POST",
          body: JSON.stringify({ partnerId })
        }
      );
      setOrders((current) =>
        current.map((item) => (item.id === response.order.id ? response.order : item))
      );
      setAssigningOrderId("");
      setSuggestions([]);
      setMessage("Delivery partner assigned.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not assign partner.");
    }
  }

  async function createPartner(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    try {
      await api("/api/admin/delivery-partners", {
        method: "POST",
        body: JSON.stringify({
          ...partnerForm,
          maxActiveOrders: Number(partnerForm.maxActiveOrders),
          baseLatitude: partnerForm.baseLatitude ? Number(partnerForm.baseLatitude) : null,
          baseLongitude: partnerForm.baseLongitude ? Number(partnerForm.baseLongitude) : null
        })
      });
      setPartnerForm(initialPartnerForm);
      setMessage("Delivery partner saved.");
      await refreshAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save partner.");
    }
  }

  async function updatePartner(partner: DeliveryPartner, overrides: Partial<DeliveryPartner>) {
    const next = { ...partner, ...overrides };
    const response = await api<PartnerResponse>(`/api/admin/delivery-partners/${partner.id}`, {
      method: "PUT",
      body: JSON.stringify({
        name: next.name,
        phone: next.phone,
        type: next.type,
        isAvailable: next.isAvailable,
        maxActiveOrders: next.maxActiveOrders,
        currentZone: next.currentZone || "",
        baseLatitude: next.baseLatitude,
        baseLongitude: next.baseLongitude,
        vehicleNumber: next.vehicleNumber || ""
      })
    });
    setPartners((current) =>
      current.map((item) => (item.id === response.partner.id ? response.partner : item))
    );
  }

  if (loading) {
    return <main className="page"><div className="panel">Loading admin...</div></main>;
  }

  if (error && !overview) {
    return (
      <main className="auth-wrap">
        <section className="auth-card stack">
          <ShieldAlert size={32} />
          <h1>Admin</h1>
          <div className="alert">{error}</div>
          <Link className="btn" href="/login">
            Sign in
          </Link>
        </section>
      </main>
    );
  }

  return (
    <main className="page admin-layout">
      <aside className="admin-tabs">
        {[
          ["overview", "Overview", ClipboardList],
          ["products", "Products", Boxes],
          ["orders", "Orders", PackagePlus],
          ["partners", "Partners", Truck],
          ["users", "Customers", Users]
        ].map(([key, label, Icon]) => (
          <button
            key={key as string}
            className={tab === key ? "btn" : "btn-secondary"}
            onClick={() => setTab(key as typeof tab)}
          >
            <Icon size={18} />
            {label as string}
          </button>
        ))}
        <button className="btn-secondary" onClick={refreshAll}>
          <RefreshCw size={18} />
          Refresh
        </button>
      </aside>

      <section className="stack">
        <div className="panel row">
          <div>
            <h1>Admin console</h1>
            <p className="muted">FreshBasket operations</p>
          </div>
          <Link className="btn-secondary" href="/">
            Storefront
          </Link>
        </div>

        {error ? <div className="alert">{error}</div> : null}
        {message ? <div className="success">{message}</div> : null}

        {tab === "overview" && overview ? (
          <div className="stack">
            <div className="metrics">
              <div className="metric">
                <span className="muted">Products</span>
                <strong>{overview.metrics.productCount}</strong>
              </div>
              <div className="metric">
                <span className="muted">Low stock</span>
                <strong>{overview.metrics.lowStockCount}</strong>
              </div>
              <div className="metric">
                <span className="muted">Open orders</span>
                <strong>{overview.metrics.openOrders}</strong>
              </div>
              <div className="metric">
                <span className="muted">Paid orders</span>
                <strong>{overview.metrics.paidOrders}</strong>
              </div>
              <div className="metric">
                <span className="muted">Available partners</span>
                <strong>{overview.metrics.partnersAvailable}</strong>
              </div>
            </div>
            <div className="panel stack">
              <h2>Recent orders</h2>
              {overview.recentOrders.map((order) => (
                <div className="order-card row" key={order.id}>
                  <div>
                    <strong>{order.orderNumber}</strong>
                    <p className="muted">{orderStatusLabels[order.status]}</p>
                  </div>
                  <strong>{formatINR(order.totalPaise)}</strong>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {tab === "products" ? (
          <div className="stack">
            <div className="panel stack">
              <h2>Categories</h2>
              <form className="row" onSubmit={createCategory}>
                <input
                  className="input"
                  value={categoryName}
                  onChange={(event) => setCategoryName(event.target.value)}
                  placeholder="Category name"
                />
                <button className="btn-secondary">
                  <Check size={18} />
                  Add
                </button>
              </form>
              <div className="filters">
                {categories.map((category) => (
                  <span className={category.isActive ? "chip active" : "chip"} key={category.id}>
                    {category.name}
                  </span>
                ))}
              </div>
            </div>

            <form className="panel form-grid" onSubmit={createProduct}>
              <h2 className="full">Add product</h2>
              <select
                className="select"
                value={productForm.categoryId}
                onChange={(event) =>
                  setProductForm({ ...productForm, categoryId: event.target.value })
                }
                required
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
              <input
                className="input"
                placeholder="Product name"
                value={productForm.name}
                onChange={(event) => setProductForm({ ...productForm, name: event.target.value })}
                required
              />
              <input
                className="input full"
                placeholder="Image URL"
                value={productForm.imageUrl}
                onChange={(event) =>
                  setProductForm({ ...productForm, imageUrl: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="SKU"
                value={productForm.sku}
                onChange={(event) => setProductForm({ ...productForm, sku: event.target.value })}
              />
              <input
                className="input"
                placeholder="Unit size"
                value={productForm.unitSize}
                onChange={(event) =>
                  setProductForm({ ...productForm, unitSize: event.target.value })
                }
                required
              />
              <input
                className="input"
                placeholder="Unit"
                value={productForm.unit}
                onChange={(event) => setProductForm({ ...productForm, unit: event.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Price"
                value={productForm.priceRupees}
                onChange={(event) =>
                  setProductForm({ ...productForm, priceRupees: event.target.value })
                }
                required
              />
              <input
                className="input"
                placeholder="MRP"
                value={productForm.mrpRupees}
                onChange={(event) =>
                  setProductForm({ ...productForm, mrpRupees: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Stock"
                value={productForm.stockQuantity}
                onChange={(event) =>
                  setProductForm({ ...productForm, stockQuantity: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Low stock at"
                value={productForm.lowStockAt}
                onChange={(event) =>
                  setProductForm({ ...productForm, lowStockAt: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="GST %"
                value={productForm.taxPercent}
                onChange={(event) =>
                  setProductForm({ ...productForm, taxPercent: event.target.value })
                }
              />
              <textarea
                className="textarea full"
                placeholder="Description"
                value={productForm.description}
                onChange={(event) =>
                  setProductForm({ ...productForm, description: event.target.value })
                }
              />
              <label className="row">
                Featured
                <input
                  type="checkbox"
                  checked={productForm.isFeatured}
                  onChange={(event) =>
                    setProductForm({ ...productForm, isFeatured: event.target.checked })
                  }
                />
              </label>
              <button className="btn full">
                <PackagePlus size={18} />
                Save product
              </button>
            </form>

            <div className="panel table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <strong>{product.name}</strong>
                        <p className="muted">{product.sku}</p>
                      </td>
                      <td>{product.category?.name}</td>
                      <td>{formatINR(product.pricePaise)}</td>
                      <td>{product.stockQuantity}</td>
                      <td>
                        <span className={product.isActive ? "status-badge" : "status-badge danger"}>
                          {product.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="filters">
                          <button
                            className="btn-secondary"
                            onClick={() =>
                              updateProduct(product, {
                                stockQuantity: product.stockQuantity + 10
                              })
                            }
                          >
                            +10
                          </button>
                          <button
                            className="btn-secondary"
                            onClick={() =>
                              updateProduct(product, { isActive: !product.isActive })
                            }
                          >
                            {product.isActive ? "Disable" : "Enable"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "orders" ? (
          <div className="stack">
            <div className="panel table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Partner</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>{order.orderNumber}</strong>
                        <p className="muted">{new Date(order.createdAt).toLocaleString("en-IN")}</p>
                      </td>
                      <td>
                        {order.customer?.name || order.customer?.email || order.customer?.phone}
                      </td>
                      <td>{formatINR(order.totalPaise)}</td>
                      <td>
                        <select
                          className="select"
                          value={order.status}
                          onChange={(event) =>
                            updateOrderStatus(order, event.target.value as OrderStatus)
                          }
                        >
                          {statuses.map((status) => (
                            <option key={status} value={status}>
                              {orderStatusLabels[status]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>{order.assignedPartner?.name || "Unassigned"}</td>
                      <td>
                        <button className="btn-secondary" onClick={() => loadSuggestions(order.id)}>
                          <Truck size={16} />
                          Assign
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {activeOrder ? (
              <div className="panel stack">
                <div className="row">
                  <h2>Assign {activeOrder.orderNumber}</h2>
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setAssigningOrderId("");
                      setSuggestions([]);
                    }}
                  >
                    Close
                  </button>
                </div>
                {suggestions.length === 0 ? (
                  <p className="muted">No available partners under capacity.</p>
                ) : (
                  <div className="grid">
                    {suggestions.map((suggestion) => (
                      <article className="order-card stack" key={suggestion.id}>
                        <div>
                          <strong>{suggestion.name}</strong>
                          <p className="muted">{suggestion.reason}</p>
                        </div>
                        <div className="metric-row">
                          <span>Score</span>
                          <strong>{suggestion.score}</strong>
                        </div>
                        <div className="metric-row">
                          <span>Load</span>
                          <strong>
                            {suggestion.activeLoad}/{suggestion.maxActiveOrders}
                          </strong>
                        </div>
                        <button className="btn" onClick={() => assignPartner(suggestion.id)}>
                          <Truck size={18} />
                          Assign
                        </button>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {tab === "partners" ? (
          <div className="stack">
            <form className="panel form-grid" onSubmit={createPartner}>
              <h2 className="full">Add delivery partner</h2>
              <input
                className="input"
                placeholder="Name"
                value={partnerForm.name}
                onChange={(event) => setPartnerForm({ ...partnerForm, name: event.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Phone"
                value={partnerForm.phone}
                onChange={(event) => setPartnerForm({ ...partnerForm, phone: event.target.value })}
                required
              />
              <input
                className="input"
                placeholder="Zone"
                value={partnerForm.currentZone}
                onChange={(event) =>
                  setPartnerForm({ ...partnerForm, currentZone: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Vehicle number"
                value={partnerForm.vehicleNumber}
                onChange={(event) =>
                  setPartnerForm({ ...partnerForm, vehicleNumber: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Max active orders"
                value={partnerForm.maxActiveOrders}
                onChange={(event) =>
                  setPartnerForm({ ...partnerForm, maxActiveOrders: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Base latitude"
                value={partnerForm.baseLatitude}
                onChange={(event) =>
                  setPartnerForm({ ...partnerForm, baseLatitude: event.target.value })
                }
              />
              <input
                className="input"
                placeholder="Base longitude"
                value={partnerForm.baseLongitude}
                onChange={(event) =>
                  setPartnerForm({ ...partnerForm, baseLongitude: event.target.value })
                }
              />
              <button className="btn full">
                <Truck size={18} />
                Save partner
              </button>
            </form>

            <div className="panel table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Zone</th>
                    <th>Load</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {partners.map((partner) => (
                    <tr key={partner.id}>
                      <td>{partner.name}</td>
                      <td>{partner.phone}</td>
                      <td>{partner.currentZone}</td>
                      <td>
                        {partner.assignedOrders?.length || 0}/{partner.maxActiveOrders}
                      </td>
                      <td>
                        <span
                          className={partner.isAvailable ? "status-badge" : "status-badge danger"}
                        >
                          {partner.isAvailable ? "Available" : "Unavailable"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-secondary"
                          onClick={() =>
                            updatePartner(partner, { isAvailable: !partner.isAvailable })
                          }
                        >
                          {partner.isAvailable ? "Pause" : "Activate"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        {tab === "users" ? (
          <div className="panel table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Orders</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((item) => (
                  <tr key={item.id}>
                    <td>{item.name || item.email}</td>
                    <td>{item.phone}</td>
                    <td>{item.role}</td>
                    <td>{item._count.orders}</td>
                    <td>{new Date(item.createdAt as unknown as string).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </main>
  );
}
