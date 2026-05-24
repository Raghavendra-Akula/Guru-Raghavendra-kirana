import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { orderStatusSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const payload = orderStatusSchema.parse(await request.json());
    const existing = await prisma.order.findUnique({
      where: { id },
      include: { items: true }
    });
    if (!existing) throw new ApiError(404, "Order not found.");

    const order = await prisma.$transaction(async (tx) => {
      if (
        payload.status === OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.CANCELLED &&
        existing.status !== OrderStatus.DELIVERED
      ) {
        for (const item of existing.items) {
          if (item.productId) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stockQuantity: { increment: item.quantity } }
            });
          }
        }
      }

      return tx.order.update({
        where: { id },
        data: {
          status: payload.status,
          deliveredAt: payload.status === OrderStatus.DELIVERED ? new Date() : undefined,
          statusEvents: {
            create: {
              status: payload.status,
              note: payload.note || null
            }
          }
        },
        include: {
          items: true,
          assignedPartner: true,
          customer: {
            select: { id: true, name: true, email: true, phone: true }
          }
        }
      });
    });

    return ok({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
