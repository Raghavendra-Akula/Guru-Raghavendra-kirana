import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { created, handleApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validators";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const payload = registerSchema.parse(await request.json());
    const phone = payload.phone || null;

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email: payload.email }, ...(phone ? [{ phone }] : [])]
      }
    });

    if (existing) {
      return Response.json(
        { error: "An account already exists with this email or phone." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name: payload.name,
        email: payload.email,
        phone,
        passwordHash: await bcrypt.hash(payload.password, 12),
        role: Role.CUSTOMER
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true
      }
    });

    await setSessionCookie(user);
    return created({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
