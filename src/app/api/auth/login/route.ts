import bcrypt from "bcryptjs";
import { ApiError, ok, handleApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validators";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const payload = loginSchema.parse(await request.json());
    const user = await prisma.user.findUnique({
      where: { email: payload.email }
    });

    if (!user || !user.passwordHash) {
      throw new ApiError(401, "Invalid email or password.");
    }

    const isValid = await bcrypt.compare(payload.password, user.passwordHash);
    if (!isValid) throw new ApiError(401, "Invalid email or password.");

    await setSessionCookie(user);
    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
