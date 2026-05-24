import bcrypt from "bcryptjs";
import { ok, handleApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { otpRequestSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const { phone } = otpRequestSchema.parse(await request.json());
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const user = await prisma.user.findUnique({ where: { phone } });

    await prisma.otpCode.create({
      data: {
        phone,
        userId: user?.id,
        codeHash: await bcrypt.hash(code, 10),
        expiresAt
      }
    });

    const devMode = process.env.OTP_DEV_MODE !== "false";
    return ok({
      message: "OTP sent.",
      expiresAt,
      devCode: devMode ? code : undefined
    });
  } catch (error) {
    return handleApiError(error);
  }
}
