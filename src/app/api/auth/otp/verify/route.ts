import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { ApiError, ok, handleApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { otpVerifySchema } from "@/lib/validators";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { phone, code } = otpVerifySchema.parse(await request.json());
    const otp = await prisma.otpCode.findFirst({
      where: {
        phone,
        consumedAt: null,
        expiresAt: { gt: new Date() }
      },
      orderBy: { createdAt: "desc" }
    });

    if (!otp || !(await bcrypt.compare(code, otp.codeHash))) {
      throw new ApiError(401, "Invalid or expired OTP.");
    }

    const user = await prisma.user.upsert({
      where: { phone },
      update: { phoneVerified: true },
      create: {
        phone,
        phoneVerified: true,
        name: `Customer ${phone.slice(-4)}`,
        role: Role.CUSTOMER
      }
    });

    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { consumedAt: new Date(), userId: user.id }
    });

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
