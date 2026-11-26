// Acceso temporal compartido al panel del Punto Dcompras (/punto), con
// usuario y contraseña, mientras el encargado real no tenga su cuenta.
// Da acceso de encargado a todos los puntos activos (no al admin).
//
// · La contraseña no está en el código: solo su hash scrypt.
// · La sesión es una cookie httpOnly firmada con HMAC (vence en 7 días).
// · Para apagarlo: PUNTO_SHARED_LOGIN=off en Vercel (o borrar este archivo
//   y su uso en lib/auth.ts), y asignar al encargado por correo en
//   /plataforma → Puntos Dcompras.

import crypto from "crypto";

export const PUNTO_COOKIE = "punto_session";
export const PUNTO_SHARED_USER = "Dcompras1";
/** Lo que queda registrado como "recibido por" / "entregado por". */
export const PUNTO_SHARED_LABEL = "dcompras1 (acceso temporal)";
const SESSION_DAYS = 7;

const SALT = "670815d45362ab2b02419a16ef1d6e82";
const HASH = "aa8fc723df95d36c547af169fdaa0adb0b36a632a3654fda918d1f17fb9e148e";

export function sharedLoginEnabled(): boolean {
  return (process.env.PUNTO_SHARED_LOGIN || "").toLowerCase() !== "off";
}

function secret(): string {
  const s = process.env.PUNTO_SESSION_SECRET || process.env.DATABASE_URL;
  if (!s) throw new Error("Falta PUNTO_SESSION_SECRET");
  return s;
}

function sign(payload: string): string {
  return crypto.createHmac("sha256", secret()).update(`punto:${payload}`).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function checkSharedCredentials(user: string, password: string): boolean {
  if (!sharedLoginEnabled()) return false;
  const userOk = user.trim().toLowerCase() === PUNTO_SHARED_USER.toLowerCase();
  const hash = crypto.scryptSync(password, SALT, 32).toString("hex");
  return safeEqual(hash, HASH) && userOk;
}

export function createSessionToken(nowMs = Date.now()): { token: string; maxAge: number } {
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const exp = String(nowMs + maxAge * 1000);
  return { token: `${exp}.${sign(exp)}`, maxAge };
}

export function verifySessionToken(token: string | undefined | null, nowMs = Date.now()): boolean {
  if (!token || !sharedLoginEnabled()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) < nowMs) return false;
  return safeEqual(sig, sign(exp));
}
