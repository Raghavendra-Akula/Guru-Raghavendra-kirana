import { requireAdmin } from "@/lib/auth";
import { created, handleApiError, ok } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { uniqueSlug } from "@/lib/slug";
import { productSchema } from "@/lib/validators";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get("categoryId");
    const query = searchParams.get("q");
    const featured = searchParams.get("featured") === "true";
    const includeInactive = searchParams.get("includeInactive") === "true";

    const products = await prisma.product.findMany({
      where: {
        ...(includeInactive ? {} : { isActive: true }),
        ...(categoryId ? { categoryId } : {}),
        ...(featured ? { isFeatured: true } : {}),
        ...(query
          ? {
              OR: [
                { name: { contains: query, mode: "insensitive" } },
                { description: { contains: query, mode: "insensitive" } }
              ]
            }
          : {})
      },
      include: { category: true },
      orderBy: [{ isFeatured: "desc" }, { name: "asc" }]
    });

    return ok({ products });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const payload = productSchema.parse(await request.json());
    const product = await prisma.product.create({
      data: {
        ...payload,
        slug: uniqueSlug(payload.name),
        description: payload.description || null,
        sku: payload.sku || null,
        imageUrl: payload.imageUrl || null,
        mrpPaise: payload.mrpPaise || null
      },
      include: { category: true }
    });

    return created({ product });
  } catch (error) {
    return handleApiError(error);
  }
}
