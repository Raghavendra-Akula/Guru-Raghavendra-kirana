import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { deliveryPartnerSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const payload = deliveryPartnerSchema.parse(await request.json());
    const partner = await prisma.deliveryPartner.update({
      where: { id },
      data: {
        ...payload,
        currentZone: payload.currentZone || null,
        vehicleNumber: payload.vehicleNumber || null
      }
    });

    return ok({ partner });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const partner = await prisma.deliveryPartner.update({
      where: { id },
      data: { isAvailable: false }
    });

    return ok({ partner });
  } catch (error) {
    return handleApiError(error);
  }
}
