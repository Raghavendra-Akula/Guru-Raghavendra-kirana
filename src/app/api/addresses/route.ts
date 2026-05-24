import { requireUser } from "@/lib/auth";
import { created, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { addressSchema } from "@/lib/validators";

export async function GET() {
  try {
    const user = await requireUser();
    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { updatedAt: "desc" }]
    });

    return ok({ addresses });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const payload = addressSchema.parse(await request.json());

    const address = await prisma.$transaction(async (tx) => {
      if (payload.isDefault) {
        await tx.address.updateMany({
          where: { userId: user.id },
          data: { isDefault: false }
        });
      }

      return tx.address.create({
        data: {
          ...payload,
          userId: user.id,
          line2: payload.line2 || null,
          landmark: payload.landmark || null
        }
      });
    });

    return created({ address });
  } catch (error) {
    return handleApiError(error);
  }
}
