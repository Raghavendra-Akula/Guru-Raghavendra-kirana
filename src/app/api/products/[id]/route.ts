import { requireAdmin } from "@/lib/auth";
import { handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { productSchema } from "@/lib/validators";

type Params = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const payload = productSchema.parse(await request.json());
    const product = await prisma.product.update({
      where: { id },
      data: {
        ...payload,
        description: payload.description || null,
        sku: payload.sku || null,
        imageUrl: payload.imageUrl || null,
        mrpPaise: payload.mrpPaise || null
      },
      include: { category: true }
    });

    return ok({ product });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  try {
    await requireAdmin();
    const { id } = await params;
    const product = await prisma.product.update({
      where: { id },
      data: { isActive: false },
      include: { category: true }
    });

    return ok({ product });
  } catch (error) {
    return handleApiError(error);
  }
}
