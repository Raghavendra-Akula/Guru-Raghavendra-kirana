import { PaymentMethod, OrderStatus, PartnerType } from "@prisma/client";
import { z } from "zod";

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, "Enter a valid 10 digit Indian mobile number.");

export const registerSchema = z.object({
  name: z.string().trim().min(2),
  email: z.string().trim().email(),
  phone: phoneSchema.optional().or(z.literal("")),
  password: z.string().min(8)
});

export const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

export const otpRequestSchema = z.object({
  phone: phoneSchema
});

export const otpVerifySchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().length(6)
});

export const googleCredentialSchema = z.object({
  credential: z.string().min(20)
});

export const categorySchema = z.object({
  name: z.string().trim().min(2),
  description: z.string().trim().optional().or(z.literal("")),
  imageUrl: z.string().url().optional().or(z.literal("")),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0)
});

export const productSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(2),
  description: z.string().trim().optional().or(z.literal("")),
  sku: z.string().trim().optional().or(z.literal("")),
  imageUrl: z.string().url().optional().or(z.literal("")),
  unit: z.string().trim().min(1),
  unitSize: z.string().trim().min(1),
  pricePaise: z.coerce.number().int().min(1),
  mrpPaise: z.coerce.number().int().min(0).optional().nullable(),
  stockQuantity: z.coerce.number().int().min(0),
  lowStockAt: z.coerce.number().int().min(0).default(5),
  taxPercent: z.coerce.number().min(0).max(28).default(0),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false)
});

export const addressSchema = z.object({
  label: z.string().trim().min(2).default("Home"),
  fullName: z.string().trim().min(2),
  phone: phoneSchema,
  line1: z.string().trim().min(5),
  line2: z.string().trim().optional().or(z.literal("")),
  landmark: z.string().trim().optional().or(z.literal("")),
  city: z.string().trim().min(2),
  state: z.string().trim().min(2),
  pincode: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6 digit pincode."),
  latitude: z.coerce.number().optional().nullable(),
  longitude: z.coerce.number().optional().nullable(),
  isDefault: z.boolean().default(false)
});

export const checkoutSchema = z.object({
  addressId: z.string().min(1),
  paymentMethod: z.nativeEnum(PaymentMethod),
  notes: z.string().trim().optional().or(z.literal("")),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().int().min(1).max(99)
      })
    )
    .min(1)
});

export const razorpayVerifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1)
});

export const deliveryPartnerSchema = z.object({
  name: z.string().trim().min(2),
  phone: phoneSchema,
  type: z.nativeEnum(PartnerType).default(PartnerType.OWN_STAFF),
  isAvailable: z.boolean().default(true),
  maxActiveOrders: z.coerce.number().int().min(1).max(50).default(5),
  currentZone: z.string().trim().optional().or(z.literal("")),
  baseLatitude: z.coerce.number().optional().nullable(),
  baseLongitude: z.coerce.number().optional().nullable(),
  vehicleNumber: z.string().trim().optional().or(z.literal(""))
});

export const orderStatusSchema = z.object({
  status: z.nativeEnum(OrderStatus),
  note: z.string().trim().optional().or(z.literal(""))
});

export const assignmentSchema = z.object({
  partnerId: z.string().min(1)
});
