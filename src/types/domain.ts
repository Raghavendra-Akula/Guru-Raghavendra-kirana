export type Role = "CUSTOMER" | "ADMIN" | "DELIVERY_PARTNER";
export type PaymentMethod = "COD" | "RAZORPAY";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type OrderStatus =
  | "PLACED"
  | "CONFIRMED"
  | "PACKING"
  | "READY_FOR_PICKUP"
  | "ASSIGNED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";
export type PartnerType = "OWN_STAFF" | "THIRD_PARTY";

export type User = {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  role: Role;
  imageUrl?: string | null;
  phoneVerified?: boolean;
  createdAt?: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  _count?: { products: number };
};

export type Product = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string | null;
  sku: string | null;
  imageUrl: string | null;
  unit: string;
  unitSize: string;
  pricePaise: number;
  mrpPaise: number | null;
  stockQuantity: number;
  lowStockAt: number;
  taxPercent: string | number;
  isActive: boolean;
  isFeatured: boolean;
  category?: Category;
};

export type Address = {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  latitude: number | null;
  longitude: number | null;
  isDefault: boolean;
};

export type OrderItem = {
  id: string;
  productId: string | null;
  productName: string;
  productSku: string | null;
  unit: string;
  pricePaise: number;
  quantity: number;
  lineTotalPaise: number;
};

export type DeliveryPartner = {
  id: string;
  name: string;
  phone: string;
  type: PartnerType;
  isAvailable: boolean;
  maxActiveOrders: number;
  currentZone: string | null;
  baseLatitude: number | null;
  baseLongitude: number | null;
  vehicleNumber: string | null;
  assignedOrders?: { id: string }[];
};

export type Order = {
  id: string;
  orderNumber: string;
  customerId: string;
  addressSnapshot: Address;
  subtotalPaise: number;
  deliveryFeePaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  notes: string | null;
  assignedPartnerId: string | null;
  assignedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
  assignedPartner?: DeliveryPartner | null;
  statusEvents?: {
    id: string;
    status: OrderStatus;
    note: string | null;
    createdAt: string;
  }[];
  customer?: User;
};

export type CartLine = {
  productId: string;
  quantity: number;
};

export type PartnerSuggestion = {
  id: string;
  name: string;
  phone: string;
  type: PartnerType;
  currentZone: string | null;
  maxActiveOrders: number;
  activeLoad: number;
  score: number;
  distanceKm: number | null;
  reason: string;
};
