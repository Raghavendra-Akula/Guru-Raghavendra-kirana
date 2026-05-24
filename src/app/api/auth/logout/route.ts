import { clearSessionCookie } from "@/lib/auth";
import { ok, handleApiError } from "@/lib/http";

export async function POST() {
  try {
    await clearSessionCookie();
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
