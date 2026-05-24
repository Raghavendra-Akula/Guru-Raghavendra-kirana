import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { categorySchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const payload = categorySchema.parse(await request.json());
    const category = await prisma.category.update({
      where: { id },
      data: {
        ...payload,
        description: payload.description || null,
        imageUrl: payload.imageUrl || null
      }
    });

    return ok({ category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const category = await prisma.category.update({
      where: { id },
      data: { isActive: false }
    });

    return ok({ category });
  } catch (error) {
    return handleApiError(error);
  }
}
