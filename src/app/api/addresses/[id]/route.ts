import { requireUser } from "@/lib/auth";
import { ApiError, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { addressSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const payload = addressSchema.parse(await request.json());
    const existing = await prisma.address.findFirst({
      where: { id, userId: user.id }
    });
    if (!existing) throw new ApiError(404, "Address not found.");

    const address = await prisma.$transaction(async (tx) => {
      if (payload.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id, id: { not: id } },
          data: { isDefault: false }
        });
      }

      return tx.address.update({
        where: { id },
        data: {
          ...payload,
          line2: payload.line2 || null,
          landmark: payload.landmark || null
        }
      });
    });

    return ok({ address });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const address = await prisma.address.findFirst({ where: { id, userId: user.id } });
    if (!address) throw new ApiError(404, "Address not found.");

    await prisma.address.delete({ where: { id } });
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
