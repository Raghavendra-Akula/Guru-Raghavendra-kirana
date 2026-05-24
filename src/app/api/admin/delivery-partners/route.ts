import { requireAdmin } from "@/lib/auth";
import { created, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { deliveryPartnerSchema } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdmin();
    const partners = await prisma.deliveryPartner.findMany({
      include: {
        assignedOrders: {
          where: {
            status: {
              in: ["ASSIGNED", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY"]
            }
          },
          select: { id: true }
        }
      },
      orderBy: [{ isAvailable: "desc" }, { name: "asc" }]
    });

    return ok({ partners });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const payload = deliveryPartnerSchema.parse(await request.json());
    const partner = await prisma.deliveryPartner.create({
      data: {
        ...payload,
        currentZone: payload.currentZone || null,
        vehicleNumber: payload.vehicleNumber || null
      }
    });

    return created({ partner });
  } catch (error) {
    return handleApiError(error);
  }
}
