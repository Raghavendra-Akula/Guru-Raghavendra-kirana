import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") as OrderStatus | null;

    const orders = await prisma.order.findMany({
      where: status ? { status } : undefined,
      include: {
        items: true,
        assignedPartner: true,
        customer: {
          select: { id: true, name: true, email: true, phone: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return ok({ orders });
  } catch (error) {
    return handleApiError(error);
  }
}
