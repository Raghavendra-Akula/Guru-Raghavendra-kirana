import { Prisma, type Product } from "@prisma/client";
import { ApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export type CheckoutItem = {
  productId: string;
  quantity: number;
};

export function createOrderNumber() {
  const stamp = Date.now().toString(36).toUpperCase();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `GRO-${stamp}-${suffix}`;
}

export function calculateDeliveryFee(subtotalPaise: number) {
  return subtotalPaise >= 49900 ? 0 : 4000;
}

export async function buildOrderPricing(items: CheckoutItem[]) {
  const ids = items.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: ids }, isActive: true },
    include: { category: true }
  });

  const productById = new Map(products.map((product) => [product.id, product]));

  const orderItems = items.map((item) => {
    const product = productById.get(item.productId);
    if (!product) throw new ApiError(400, "One or more products are unavailable.");
    if (product.stockQuantity < item.quantity) {
      throw new ApiError(409, `${product.name} has only ${product.stockQuantity} left.`);
    }

    const lineTotalPaise = product.pricePaise * item.quantity;
    const taxPercent = Number(product.taxPercent);
    const taxPaise = Math.round((lineTotalPaise * taxPercent) / 100);

    return {
      product,
      quantity: item.quantity,
      lineTotalPaise,
      taxPaise
    };
  });

  const subtotalPaise = orderItems.reduce((sum, item) => sum + item.lineTotalPaise, 0);
  const taxPaise = orderItems.reduce((sum, item) => sum + item.taxPaise, 0);
  const deliveryFeePaise = calculateDeliveryFee(subtotalPaise);
  const discountPaise = 0;
  const totalPaise = subtotalPaise + taxPaise + deliveryFeePaise - discountPaise;

  return {
    orderItems,
    subtotalPaise,
    taxPaise,
    deliveryFeePaise,
    discountPaise,
    totalPaise
  };
}

export function productSnapshot(product: Product) {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    unit: product.unit,
    unitSize: product.unitSize,
    imageUrl: product.imageUrl,
    pricePaise: product.pricePaise
  } satisfies Prisma.InputJsonObject;
}

export async function decrementStock(
  tx: Prisma.TransactionClient,
  items: { product: Product; quantity: number }[]
) {
  for (const item of items) {
    const result = await tx.product.updateMany({
      where: {
        id: item.product.id,
        stockQuantity: { gte: item.quantity }
      },
      data: {
        stockQuantity: { decrement: item.quantity }
      }
    });

    if (result.count !== 1) {
      throw new ApiError(409, `${item.product.name} went out of stock.`);
    }
  }
}
