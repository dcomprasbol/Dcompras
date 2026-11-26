import { NextResponse } from "next/server";
import { PUNTO_COOKIE } from "@/lib/puntoSession";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(PUNTO_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
