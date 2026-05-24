import { requireAdmin } from "@/lib/auth";
import { created, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/slug";
import { categorySchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("includeInactive") === "true";
    const categories = await prisma.category.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: { products: true }
        }
      }
    });

    return ok({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const payload = categorySchema.parse(await request.json());
    const category = await prisma.category.create({
      data: {
        ...payload,
        description: payload.description || null,
        imageUrl: payload.imageUrl || null,
        slug: uniqueSlug(payload.name)
      }
    });

    return created({ category });
  } catch (error) {
    return handleApiError(error);
  }
}
