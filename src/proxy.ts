import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

// No Next.js 16 o antigo middleware.ts se chama proxy.ts.
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  // Uploads validate session, role and Origin in their Route Handler. Exclude them so Proxy does not buffer GLBs.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|api/organization/logo|api/vehicles/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
