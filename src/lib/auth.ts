import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { Role, type User } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/http";

const COOKIE_NAME = "grocery_session";

type SessionPayload = {
  sub: string;
  role: Role;
};

function getSecret() {
  const secret = process.env.JWT_SECRET || "development-secret-change-me-32chars";
  return new TextEncoder().encode(secret);
}

export async function createSessionToken(user: Pick<User, "id" | "role">) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function setSessionCookie(user: Pick<User, "id" | "role">) {
  const cookieStore = await cookies();
  const token = await createSessionToken(user);
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

async function readSessionPayload(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (!payload.sub || !payload.role) return null;
    return { sub: payload.sub, role: payload.role as Role };
  } catch {
    return null;
  }
}

export async function getCurrentUser() {
  const payload = await readSessionPayload();
  if (!payload) return null;

  return prisma.user.findUnique({
    where: { id: payload.sub },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      imageUrl: true,
      phoneVerified: true,
      createdAt: true
    }
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "Please sign in to continue.");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== Role.ADMIN) {
    throw new ApiError(403, "Admin access is required.");
  }
  return user;
}
