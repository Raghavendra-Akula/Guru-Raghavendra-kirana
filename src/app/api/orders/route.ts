import { PaymentMethod, PaymentStatus, OrderStatus, Role } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { ApiError, created, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { getRazorpayClient } from "@/lib/razorpay";
import {
  buildOrderPricing,
  createOrderNumber,
  decrementStock,
  productSnapshot
} from "@/lib/orders";
import { checkoutSchema } from "@/lib/validators";

export async function GET() {
  try {
    const user = await requireUser();
    const orders = await prisma.order.findMany({
      where: user.role === Role.ADMIN ? undefined : { customerId: user.id },
      include: {
        items: true,
        assignedPartner: true
      },
      orderBy: { createdAt: "desc" }
    });

    return ok({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (user.role !== Role.CUSTOMER) {
      throw new ApiError(
        403,
        "Admin accounts cannot place customer orders. Use a customer account for checkout."
      );
    }

    const payload = checkoutSchema.parse(await request.json());
    const address = await prisma.address.findFirst({
      where: { id: payload.addressId, userId: user.id }
    });
    if (!address) throw new ApiError(400, "Select a valid delivery address.");

    const pricing = await buildOrderPricing(payload.items);
    const orderNumber = createOrderNumber();
    let razorpayOrderId: string | null = null;

    if (payload.paymentMethod === PaymentMethod.RAZORPAY) {
      const razorpay = getRazorpayClient();
      const razorpayOrder = await razorpay.orders.create({
        amount: pricing.totalPaise,
        currency: "INR",
        receipt: orderNumber,
        notes: {
          orderNumber,
          customerId: user.id
        }
      });

      razorpayOrderId = razorpayOrder.id;
    }

    const order = await prisma.$transaction(async (tx) => {
      await decrementStock(tx, pricing.orderItems);

      return tx.order.create({
        data: {
          orderNumber,
          customerId: user.id,
          addressId: address.id,
          addressSnapshot: {
            label: address.label,
            fullName: address.fullName,
            phone: address.phone,
            line1: address.line1,
            line2: address.line2,
            landmark: address.landmark,
            city: address.city,
            state: address.state,
            pincode: address.pincode,
            latitude: address.latitude,
            longitude: address.longitude
          },
          subtotalPaise: pricing.subtotalPaise,
          deliveryFeePaise: pricing.deliveryFeePaise,
          discountPaise: pricing.discountPaise,
          taxPaise: pricing.taxPaise,
          totalPaise: pricing.totalPaise,
          paymentMethod: payload.paymentMethod,
          paymentStatus:
            payload.paymentMethod === PaymentMethod.COD
              ? PaymentStatus.PENDING
              : PaymentStatus.PENDING,
          status:
            payload.paymentMethod === PaymentMethod.COD
              ? OrderStatus.CONFIRMED
              : OrderStatus.PLACED,
          razorpayOrderId,
          notes: payload.notes || null,
          items: {
            create: pricing.orderItems.map((item) => ({
              productId: item.product.id,
              productName: item.product.name,
              productSku: item.product.sku,
              unit: `${item.product.unitSize} ${item.product.unit}`,
              pricePaise: item.product.pricePaise,
              quantity: item.quantity,
              lineTotalPaise: item.lineTotalPaise,
              productSnapshot: productSnapshot(item.product)
            }))
          },
          statusEvents: {
            create: {
              status:
                payload.paymentMethod === PaymentMethod.COD
                  ? OrderStatus.CONFIRMED
                  : OrderStatus.PLACED,
              note:
                payload.paymentMethod === PaymentMethod.COD
                  ? "Order placed with cash on delivery."
                  : "Razorpay payment order created."
            }
          }
        },
        include: {
          items: true,
          assignedPartner: true
        }
      });
    });

    return created({
      order,
      razorpay:
        payload.paymentMethod === PaymentMethod.RAZORPAY
          ? {
              keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID,
              orderId: razorpayOrderId,
              amount: pricing.totalPaise,
              currency: "INR",
              name: "FreshBasket",
              description: `Order ${order.orderNumber}`,
              prefill: {
                name: user.name || address.fullName,
                email: user.email || "",
                contact: user.phone || address.phone
              }
            }
          : null
    });
  } catch (error) {
    return handleApiError(error);
  }
}
