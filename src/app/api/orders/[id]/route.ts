import { Role } from "@prisma/client";
import { requireUser } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        assignedPartner: true,
        statusEvents: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    if (!order) throw new ApiError(404, "Order not found.");
    if (user.role !== Role.ADMIN && order.customerId !== user.id) {
      throw new ApiError(403, "You cannot view this order.");
    }

    return ok({ order });
  } catch (error) {
    return handleApiError(error);
  }
}
