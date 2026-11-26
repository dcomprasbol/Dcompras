import { NextRequest, NextResponse } from "next/server";
import { RATE_LIMITS, rateLimit } from "@/lib/rateLimit";
import { PUNTO_COOKIE, checkSharedCredentials, createSessionToken } from "@/lib/puntoSession";

// Entrada con usuario y contraseña al panel del Punto Dcompras (acceso
// temporal compartido, ver lib/puntoSession.ts).
export async function POST(req: NextRequest) {
  const limited = await rateLimit(req, RATE_LIMITS.puntoLogin);
  if (limited) return limited;
  const body = await req.json().catch(() => ({}));
  const user = typeof body.user === "string" ? body.user : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!checkSharedCredentials(user, password)) {
    return NextResponse.json({ error: "Usuario o contraseña incorrectos" }, { status: 401 });
  }
  const { token, maxAge } = createSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PUNTO_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
  return res;
}
