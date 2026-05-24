import { OAuth2Client } from "google-auth-library";
import { Role } from "@prisma/client";
import { ApiError, ok, handleApiError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { googleCredentialSchema } from "@/lib/validators";
import { setSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { credential } = googleCredentialSchema.parse(await request.json());
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) throw new ApiError(500, "Google client ID is not configured.");

    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: clientId
    });

    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw new ApiError(401, "Google sign-in could not be verified.");
    }

    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ googleSub: payload.sub }, { email: payload.email }]
      }
    });

    const user = existing
      ? await prisma.user.update({
          where: { id: existing.id },
          data: {
            googleSub: payload.sub,
            email: existing.email || payload.email,
            name: existing.name || payload.name,
            imageUrl: existing.imageUrl || payload.picture
          }
        })
      : await prisma.user.create({
          data: {
            googleSub: payload.sub,
            email: payload.email,
            name: payload.name,
            imageUrl: payload.picture,
            role: Role.CUSTOMER
          }
        });

    await setSessionCookie(user);
    return ok({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        imageUrl: user.imageUrl
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
