import { OrderStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/auth";
import { getPartnerSuggestions } from "@/lib/assignment";
import { ApiError, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { assignmentSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const suggestions = await getPartnerSuggestions(id);
    return ok({ suggestions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request, { params }: Params) {
  try {
    const admin = await requireAdmin();
    const { id } = await params;
    const { partnerId } = assignmentSchema.parse(await request.json());
    const [order, partner] = await Promise.all([
      prisma.order.findUnique({ where: { id } }),
      prisma.deliveryPartner.findUnique({ where: { id: partnerId } })
    ]);

    if (!order) throw new ApiError(404, "Order not found.");
    if (!partner || !partner.isAvailable) {
      throw new ApiError(400, "Delivery partner is unavailable.");
    }

    const suggestions = await getPartnerSuggestions(id);
    const selected = suggestions.find((item) => item.id === partnerId);
    if (!selected) {
      throw new ApiError(400, "Delivery partner is at capacity or unavailable.");
    }

    const updated = await prisma.order.update({
      where: { id },
      data: {
        assignedPartnerId: partnerId,
        assignedAt: new Date(),
        status: OrderStatus.ASSIGNED,
        assignments: {
          create: {
            partnerId,
            assignedById: admin.id,
            score: selected.score,
            distanceKm: selected.distanceKm,
            activeLoad: selected.activeLoad,
            reason: selected.reason
          }
        },
        statusEvents: {
          create: {
            status: OrderStatus.ASSIGNED,
            note: `Assigned to ${partner.name}.`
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

    return ok({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}
