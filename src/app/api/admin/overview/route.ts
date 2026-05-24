import { OrderStatus, PaymentStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await requireAdmin();
    const [
      productCount,
      lowStockCount,
      openOrders,
      paidOrders,
      partnersAvailable,
      recentOrders
    ] = await Promise.all([
      prisma.product.count({ where: { isActive: true } }),
      prisma.product.count({
        where: { isActive: true, stockQuantity: { lte: prisma.product.fields.lowStockAt } }
      }),
      prisma.order.count({
        where: {
          status: {
            notIn: [OrderStatus.DELIVERED, OrderStatus.CANCELLED]
          }
        }
      }),
      prisma.order.count({ where: { paymentStatus: PaymentStatus.PAID } }),
      prisma.deliveryPartner.count({ where: { isAvailable: true } }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { items: true, assignedPartner: true, customer: true }
      })
    ]);

    return ok({
      metrics: {
        productCount,
        lowStockCount,
        openOrders,
        paidOrders,
        partnersAvailable
      },
      recentOrders
    });
  } catch (error) {
    return handleApiError(error);
  }
}
